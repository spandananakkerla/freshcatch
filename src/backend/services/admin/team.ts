import { prisma } from "@/backend/db/client";
import { audit } from "@/backend/services/admin/audit";
import { AdminError } from "@/backend/services/admin/catalogue";
import { teamChangeProblem, type AdminLevelKey } from "@/shared/rules/team";
import type { AdminStore, AdminTeamData } from "@/shared/types/admin";

// Who is an admin, at which level and for which stores (D-189). Head admins only; every change is recorded in the audit log.

export async function getTeam(): Promise<AdminTeamData> {
  const [users, stores] = await Promise.all([
    prisma.user.findMany({ where: { role: "ADMIN" }, orderBy: { id: "asc" }, select: { id: true, name: true, email: true, adminLevel: true, createdAt: true, storeAccess: { select: { darkStoreId: true } } } }),
    prisma.darkStore.findMany({ where: { active: true }, orderBy: { id: "asc" }, select: { id: true, name: true, city: true } }),
  ]);
  return {
    members: users.map((u) => ({ id: u.id, name: u.name, email: u.email, level: u.adminLevel, storeIds: u.storeAccess.map((s) => s.darkStoreId).sort((a, b) => a - b), joined: u.createdAt })),
    stores: stores as AdminStore[],
  };
}

async function checkStores(storeIds: number[]): Promise<number[]> {
  const ids = [...new Set(storeIds)];
  const found = await prisma.darkStore.count({ where: { id: { in: ids } } });
  if (found !== ids.length) throw new AdminError("One of the stores does not exist.");
  return ids;
}

/** Sets the level and the stores of an account that is already an admin, or removes its admin access (level null). */
export async function changeMember(actor: { id: number; email: string }, input: { userId: number; level: AdminLevelKey | null; storeIds: number[] }): Promise<void> {
  const storeIds = input.level === null ? [] : await checkStores(input.storeIds);
  await prisma.$transaction(async (tx) => {
    const t = await tx.user.findFirst({ where: { id: input.userId, role: "ADMIN" }, select: { id: true, adminLevel: true, storeAccess: { select: { darkStoreId: true } } } });
    if (!t) throw new AdminError("That admin was not found.", 404);
    const headCount = await tx.user.count({ where: { role: "ADMIN", adminLevel: "HEAD" } });
    const problem = teamChangeProblem({ actorId: actor.id, targetId: t.id, targetIsHead: t.adminLevel === "HEAD", headCount, newLevel: input.level, storeCount: storeIds.length });
    if (problem) throw new AdminError(problem, 409);
    const before = { level: t.adminLevel, stores: t.storeAccess.map((s) => s.darkStoreId).sort((a, b) => a - b) };
    if (input.level === null) {
      await tx.storeAssignment.deleteMany({ where: { userId: t.id } });
      await tx.user.update({ where: { id: t.id }, data: { role: "CUSTOMER", adminLevel: "HEAD" } });
      await audit(tx, actor.email, "ADMIN_LEVEL", "User", t.id, before, { level: "removed", stores: [] });
      return;
    }
    await tx.storeAssignment.deleteMany({ where: { userId: t.id, darkStoreId: { notIn: storeIds } } });
    for (const id of storeIds) await tx.storeAssignment.upsert({ where: { userId_darkStoreId: { userId: t.id, darkStoreId: id } }, update: {}, create: { userId: t.id, darkStoreId: id } });
    await tx.user.update({ where: { id: t.id }, data: { adminLevel: input.level } });
    await audit(tx, actor.email, "ADMIN_LEVEL", "User", t.id, before, { level: input.level, stores: [...storeIds].sort((a, b) => a - b) });
  });
}

/** Makes an existing customer account an admin. The person signs up first; this never creates accounts or touches passwords. */
export async function addMember(actor: { id: number; email: string }, input: { email: string; level: AdminLevelKey; storeIds: number[] }): Promise<void> {
  const storeIds = await checkStores(input.storeIds);
  await prisma.$transaction(async (tx) => {
    const u = await tx.user.findUnique({ where: { email: input.email.trim().toLowerCase() }, select: { id: true, role: true } });
    if (!u) throw new AdminError("No account has that email. The person must sign up first, then you can add them here.", 404);
    if (u.role === "ADMIN") throw new AdminError("That account is already an admin. Change them in the list below.", 409);
    const problem = teamChangeProblem({ actorId: actor.id, targetId: u.id, targetIsHead: false, headCount: 1, newLevel: input.level, storeCount: storeIds.length });
    if (problem) throw new AdminError(problem, 409);
    await tx.user.update({ where: { id: u.id }, data: { role: "ADMIN", adminLevel: input.level } });
    for (const id of storeIds) await tx.storeAssignment.upsert({ where: { userId_darkStoreId: { userId: u.id, darkStoreId: id } }, update: {}, create: { userId: u.id, darkStoreId: id } });
    await audit(tx, actor.email, "ADMIN_LEVEL", "User", u.id, { level: "customer" }, { level: input.level, stores: [...storeIds].sort((a, b) => a - b) });
  });
}
