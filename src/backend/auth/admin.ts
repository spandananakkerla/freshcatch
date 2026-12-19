import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { redirect } from "next/navigation";
import { getCurrentUser, requireAdmin } from "@/backend/auth/session";
import { prisma } from "@/backend/db/client";
import { can, resolvePermissions, roleKeyForOldLevel, systemRole } from "@/shared/rules/permissions";
import type { AdminContext, AdminStore } from "@/shared/types/admin";

export const ADMIN_STORE_COOKIE = "fc_admin_store";

/** The stores this admin may manage (D-061), the one they are working in now, and what their role lets them do (D-190). */
export async function getAdminContext(userId: number): Promise<AdminContext> {
  const [rows, who] = await Promise.all([
    prisma.storeAssignment.findMany({ where: { userId }, include: { darkStore: true }, orderBy: { darkStoreId: "asc" } }),
    prisma.user.findUnique({ where: { id: userId }, select: { adminLevel: true, adminRoleKey: true, customRole: { select: { name: true, permissions: { select: { permission: true } } } } } }),
  ]);
  const stores: AdminStore[] = rows.map((r) => ({ id: r.darkStore.id, name: r.darkStore.name, city: r.darkStore.city }));
  const wanted = Number((await cookies()).get(ADMIN_STORE_COOKIE)?.value);
  const current = stores.find((s) => s.id === wanted) ?? stores[0] ?? null;
  const custom = who?.customRole ?? null;
  const roleKey = custom ? null : who?.adminRoleKey ?? roleKeyForOldLevel(who?.adminLevel);
  const permissions = resolvePermissions({ roleKey, customPermissions: custom ? custom.permissions.map((p) => p.permission) : null, oldLevel: who?.adminLevel ?? null });
  return { stores, current, roleName: custom?.name ?? systemRole(roleKey)?.name ?? "Admin", isOwner: !custom && roleKey === "owner", permissions };
}

/** For admin pages: the admin and their store context. */
export async function requireAdminContext() {
  const user = await requireAdmin();
  return { user, ctx: await getAdminContext(user.id) };
}

/** For pages that need a permission: an admin without it goes back to the dashboard, which says so. */
export async function requirePermission(permission: string) {
  const r = await requireAdminContext();
  if (!can(r.ctx.permissions, permission)) redirect("/admin?denied=1");
  return r;
}

/** The stores whose customers and tickets this admin may see: every store (null) with "scope.all_stores", else their own. */
export const storeScope = (ctx: AdminContext): number[] | null => (can(ctx.permissions, "scope.all_stores") ? null : ctx.stores.map((s) => s.id));

/** For admin API routes: a response to return when the caller is not an admin, otherwise the admin and store. `permission` also needs that key. */
export async function adminApiGuard(opts: { permission?: string } = {}): Promise<{ user: { id: number; email: string }; ctx: AdminContext } | NextResponse> {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please log in." }, { status: 401 });
  if (user.role !== "ADMIN") return NextResponse.json({ error: "Admins only." }, { status: 403 });
  if (!user.adminActive) return NextResponse.json({ error: "Your admin access is switched off. Ask an owner." }, { status: 403 });
  const ctx = await getAdminContext(user.id);
  if (opts.permission && !can(ctx.permissions, opts.permission)) return NextResponse.json({ error: "Your role does not allow this." }, { status: 403 });
  return { user, ctx };
}

/** An admin may only touch a store they are assigned to. */
export async function canManageStore(userId: number, storeId: number): Promise<boolean> {
  return (await prisma.storeAssignment.count({ where: { userId, darkStoreId: storeId } })) > 0;
}
