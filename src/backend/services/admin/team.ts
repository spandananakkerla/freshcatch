import bcrypt from "bcryptjs";
import { prisma } from "@/backend/db/client";
import { audit } from "@/backend/services/admin/audit";
import { AdminError } from "@/backend/services/admin/catalogue";
import type { Tx } from "@/backend/services/stock";
import { ALL_PERMISSIONS, SYSTEM_ROLES, customRoleProblem, parseRoleRef, roleKeyForOldLevel, systemRole } from "@/shared/rules/permissions";
import { teamChangeProblem } from "@/shared/rules/team";
import type { AdminRoleRow, AdminStore, AdminTeamData } from "@/shared/types/admin";

// Who is an admin, which role they hold and for which stores, and the roles themselves (D-189, D-190). Only people with the
// "team.manage" permission reach this code (checked in the API); every change is recorded in the audit log.

type Actor = { id: number; email: string; isOwner: boolean };

/** Every team or role change asks the person making it for their own password again (D-192). Only wrong passwords count against the limit: 8 in 10 minutes. */
const wrongTries = new Map<number, number[]>();
export async function checkActorPassword(actorId: number, password: string): Promise<void> {
  const recent = (wrongTries.get(actorId) ?? []).filter((t) => Date.now() - t < 10 * 60_000);
  if (recent.length >= 8) throw new AdminError("Too many wrong passwords. Please wait a few minutes.", 429);
  const me = await prisma.user.findUnique({ where: { id: actorId }, select: { passwordHash: true } });
  if (!me || !(await bcrypt.compare(password, me.passwordHash))) {
    wrongTries.set(actorId, [...recent, Date.now()]);
    throw new AdminError("That password is not right. Nothing was changed.", 403);
  }
}

/** The role an admin holds, as "owner", "manager" ... or "custom:7". An admin with no role yet falls back to their old level. */
const roleRefOf = (u: { adminRoleKey: string | null; customRoleId: number | null; adminLevel: string }): string =>
  u.customRoleId ? `custom:${u.customRoleId}` : u.adminRoleKey && systemRole(u.adminRoleKey) ? u.adminRoleKey : roleKeyForOldLevel(u.adminLevel);

export async function getTeam(): Promise<AdminTeamData> {
  const [users, stores, customs] = await Promise.all([
    prisma.user.findMany({ where: { role: "ADMIN" }, orderBy: { id: "asc" }, select: { id: true, name: true, email: true, adminLevel: true, adminRoleKey: true, customRoleId: true, adminActive: true, createdAt: true, storeAccess: { select: { darkStoreId: true } } } }),
    prisma.darkStore.findMany({ where: { active: true }, orderBy: { id: "asc" }, select: { id: true, name: true, city: true } }),
    prisma.adminRole.findMany({ orderBy: { name: "asc" }, include: { permissions: { select: { permission: true } } } }),
  ]);
  const roles: AdminRoleRow[] = [
    ...SYSTEM_ROLES.map((r) => ({ ref: r.key, name: r.name, description: r.description, system: true, permissions: [...r.permissions], members: 0 })),
    ...customs.map((r) => ({ ref: `custom:${r.id}`, name: r.name, description: r.description, system: false, permissions: r.permissions.map((p) => p.permission).filter((p) => ALL_PERMISSIONS.includes(p)), members: 0 })),
  ];
  const members = users.map((u) => {
    const role = roleRefOf(u);
    const row = roles.find((r) => r.ref === role);
    if (row) row.members++;
    return { id: u.id, name: u.name, email: u.email, role, roleName: row?.name ?? "Admin", active: u.adminActive, storeIds: u.storeAccess.map((s) => s.darkStoreId).sort((a, b) => a - b), joined: u.createdAt };
  });
  return { members, stores: stores as AdminStore[], roles };
}

async function checkStores(storeIds: number[]): Promise<number[]> {
  const ids = [...new Set(storeIds)];
  if (ids.length && (await prisma.darkStore.count({ where: { id: { in: ids } } })) !== ids.length) throw new AdminError("One of the stores does not exist.");
  return ids;
}

/** Looks a role reference up. A custom role that holds the Team permission counts as powerful: only an owner may hand it out. */
async function resolveRole(tx: Tx, ref: string, actor: Actor): Promise<{ data: { adminRoleKey: string | null; customRoleId: number | null; adminLevel: "HEAD" | "STORE" }; isOwner: boolean; label: string }> {
  const r = parseRoleRef(ref);
  if (!r) throw new AdminError("Choose a role.");
  if (r.kind === "system") return { data: { adminRoleKey: r.key, customRoleId: null, adminLevel: r.key === "owner" ? "HEAD" : "STORE" }, isOwner: r.key === "owner", label: systemRole(r.key)!.name };
  const role = await tx.adminRole.findUnique({ where: { id: r.id }, include: { permissions: { select: { permission: true } } } });
  if (!role) throw new AdminError("That role no longer exists.", 404);
  if (role.permissions.some((p) => p.permission === "team.manage") && !actor.isOwner) throw new AdminError("Only an owner can give a role that includes the Team permission.", 403);
  return { data: { adminRoleKey: null, customRoleId: role.id, adminLevel: "STORE" }, isOwner: false, label: role.name };
}

const ownerWhere = { role: "ADMIN" as const, adminActive: true, customRoleId: null, OR: [{ adminRoleKey: "owner" }, { adminRoleKey: null, adminLevel: "HEAD" as const }] };

/** Gives an admin another role and stores, or removes their admin access (role null). */
export async function changeMember(actor: Actor, input: { userId: number; role: string | null; storeIds: number[] }): Promise<void> {
  const storeIds = input.role === null ? [] : await checkStores(input.storeIds);
  await prisma.$transaction(async (tx) => {
    const t = await tx.user.findFirst({ where: { id: input.userId, role: "ADMIN" }, select: { id: true, adminLevel: true, adminRoleKey: true, customRoleId: true, storeAccess: { select: { darkStoreId: true } } } });
    if (!t) throw new AdminError("That admin was not found.", 404);
    const next = input.role === null ? null : await resolveRole(tx, input.role, actor);
    const problem = teamChangeProblem({ actorId: actor.id, actorIsOwner: actor.isOwner, targetId: t.id, targetIsOwner: roleRefOf(t) === "owner", ownerCount: await tx.user.count({ where: ownerWhere }), newIsOwner: next ? next.isOwner : null, storeCount: storeIds.length });
    if (problem) throw new AdminError(problem, 409);
    const before = { role: roleRefOf(t), stores: t.storeAccess.map((s) => s.darkStoreId).sort((a, b) => a - b) };
    if (!next) {
      await tx.storeAssignment.deleteMany({ where: { userId: t.id } });
      await tx.user.update({ where: { id: t.id }, data: { role: "CUSTOMER", adminLevel: "HEAD", adminRoleKey: null, customRoleId: null } });
      await audit(tx, actor.email, "ADMIN_LEVEL", "User", t.id, before, { role: "removed", stores: [] });
      return;
    }
    await tx.storeAssignment.deleteMany({ where: { userId: t.id, darkStoreId: { notIn: storeIds } } });
    for (const id of storeIds) await tx.storeAssignment.upsert({ where: { userId_darkStoreId: { userId: t.id, darkStoreId: id } }, update: {}, create: { userId: t.id, darkStoreId: id } });
    await tx.user.update({ where: { id: t.id }, data: next.data });
    await audit(tx, actor.email, "ADMIN_LEVEL", "User", t.id, before, { role: next.label, stores: [...storeIds].sort((a, b) => a - b) });
  });
}

/** Makes an existing customer account an admin. The person signs up first; this never creates accounts or touches passwords. */
export async function addMember(actor: Actor, input: { email: string; role: string; storeIds: number[] }): Promise<void> {
  const storeIds = await checkStores(input.storeIds);
  await prisma.$transaction(async (tx) => {
    const u = await tx.user.findUnique({ where: { email: input.email.trim().toLowerCase() }, select: { id: true, role: true } });
    if (!u) throw new AdminError("No account has that email. The person must sign up first, then you can add them here.", 404);
    if (u.role === "ADMIN") throw new AdminError("That account is already an admin. Change them in the list below.", 409);
    const next = await resolveRole(tx, input.role, actor);
    const problem = teamChangeProblem({ actorId: actor.id, actorIsOwner: actor.isOwner, targetId: u.id, targetIsOwner: false, ownerCount: 2, newIsOwner: next.isOwner, storeCount: storeIds.length });
    if (problem) throw new AdminError(problem, 409);
    await tx.user.update({ where: { id: u.id }, data: { role: "ADMIN", ...next.data } });
    for (const id of storeIds) await tx.storeAssignment.upsert({ where: { userId_darkStoreId: { userId: u.id, darkStoreId: id } }, update: {}, create: { userId: u.id, darkStoreId: id } });
    await audit(tx, actor.email, "ADMIN_LEVEL", "User", u.id, { role: "customer" }, { role: next.label, stores: [...storeIds].sort((a, b) => a - b) });
  });
}

// ---- Roles made in the portal ----

type RoleInput = { name: string; description: string; permissions: string[] };

/** Only an owner may put the Team permission in a role, so nobody can hand themselves every power through a role. */
function guardRolePermissions(actor: Actor, permissions: string[], alreadyHadTeam: boolean) {
  if (permissions.includes("team.manage") && !alreadyHadTeam && !actor.isOwner) throw new AdminError("Only an owner can put the Team permission in a role.", 403);
}

export async function createRole(actor: Actor, input: RoleInput): Promise<number> {
  const permissions = [...new Set(input.permissions)];
  const taken = (await prisma.adminRole.findMany({ select: { name: true } })).map((r) => r.name);
  const problem = customRoleProblem({ name: input.name, permissions, takenNames: taken });
  if (problem) throw new AdminError(problem, 409);
  guardRolePermissions(actor, permissions, false);
  return prisma.$transaction(async (tx) => {
    const role = await tx.adminRole.create({ data: { name: input.name.trim(), description: input.description.trim().slice(0, 120), permissions: { create: permissions.map((permission) => ({ permission })) } } });
    await audit(tx, actor.email, "ROLE_CREATE", "AdminRole", role.id, undefined, { name: role.name, permissions: [...permissions].sort().join(", ") });
    return role.id;
  });
}

export async function updateRole(actor: Actor, input: RoleInput & { id: number }): Promise<void> {
  const permissions = [...new Set(input.permissions)];
  await prisma.$transaction(async (tx) => {
    const role = await tx.adminRole.findUnique({ where: { id: input.id }, include: { permissions: { select: { permission: true } } } });
    if (!role) throw new AdminError("That role was not found.", 404);
    const taken = (await tx.adminRole.findMany({ where: { id: { not: role.id } }, select: { name: true } })).map((r) => r.name);
    const problem = customRoleProblem({ name: input.name, permissions, takenNames: taken });
    if (problem) throw new AdminError(problem, 409);
    const had = role.permissions.map((p) => p.permission);
    guardRolePermissions(actor, permissions, had.includes("team.manage"));
    if (had.includes("team.manage") && !actor.isOwner) throw new AdminError("Only an owner can change a role that includes the Team permission.", 403);
    await tx.adminRolePermission.deleteMany({ where: { roleId: role.id } });
    await tx.adminRolePermission.createMany({ data: permissions.map((permission) => ({ roleId: role.id, permission })) });
    await tx.adminRole.update({ where: { id: role.id }, data: { name: input.name.trim(), description: input.description.trim().slice(0, 120) } });
    await audit(tx, actor.email, "ROLE_UPDATE", "AdminRole", role.id, { name: role.name, permissions: [...had].sort().join(", ") }, { name: input.name.trim(), permissions: [...permissions].sort().join(", ") });
  });
}

export async function deleteRole(actor: Actor, id: number): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const role = await tx.adminRole.findUnique({ where: { id }, include: { permissions: { select: { permission: true } }, _count: { select: { users: true } } } });
    if (!role) throw new AdminError("That role was not found.", 404);
    if (role._count.users > 0) throw new AdminError(`${role._count.users} ${role._count.users === 1 ? "person holds" : "people hold"} this role. Move them to another role first.`, 409);
    if (role.permissions.some((p) => p.permission === "team.manage") && !actor.isOwner) throw new AdminError("Only an owner can delete a role that includes the Team permission.", 403);
    await tx.adminRole.delete({ where: { id } });
    await audit(tx, actor.email, "ROLE_DELETE", "AdminRole", id, { name: role.name }, undefined);
  });
}

/** Switches an admin's portal access off or on without changing their role or stores. An owner can be switched off only while another active owner remains. */
export async function setMemberActive(actor: Actor, input: { userId: number; active: boolean }): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const t = await tx.user.findFirst({ where: { id: input.userId, role: "ADMIN" }, select: { id: true, adminLevel: true, adminRoleKey: true, customRoleId: true, adminActive: true } });
    if (!t) throw new AdminError("That admin was not found.", 404);
    if (t.adminActive === input.active) return;
    if (!input.active) {
      const problem = teamChangeProblem({ actorId: actor.id, actorIsOwner: actor.isOwner, targetId: t.id, targetIsOwner: roleRefOf(t) === "owner", ownerCount: await tx.user.count({ where: ownerWhere }), newIsOwner: false, storeCount: 1 });
      if (problem) throw new AdminError(problem, 409);
    } else if (roleRefOf(t) === "owner" && !actor.isOwner) throw new AdminError("Only an owner can switch an owner back on.", 403);
    await tx.user.update({ where: { id: t.id }, data: { adminActive: input.active } });
    await audit(tx, actor.email, "ADMIN_LEVEL", "User", t.id, { access: t.adminActive ? "on" : "off" }, { access: input.active ? "on" : "off" });
  });
}
