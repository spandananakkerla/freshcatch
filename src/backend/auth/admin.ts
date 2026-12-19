import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { getCurrentUser, requireAdmin } from "@/backend/auth/session";
import { prisma } from "@/backend/db/client";
import type { AdminContext, AdminStore } from "@/shared/types/admin";

export const ADMIN_STORE_COOKIE = "fc_admin_store";

/** The stores this admin may manage (D-061) and the one they are working in now. */
export async function getAdminContext(userId: number): Promise<AdminContext> {
  const [rows, who] = await Promise.all([
    prisma.storeAssignment.findMany({ where: { userId }, include: { darkStore: true }, orderBy: { darkStoreId: "asc" } }),
    prisma.user.findUnique({ where: { id: userId }, select: { adminLevel: true } }),
  ]);
  const stores: AdminStore[] = rows.map((r) => ({ id: r.darkStore.id, name: r.darkStore.name, city: r.darkStore.city }));
  const wanted = Number((await cookies()).get(ADMIN_STORE_COOKIE)?.value);
  const current = stores.find((s) => s.id === wanted) ?? stores[0] ?? null;
  return { stores, current, level: who?.adminLevel === "STORE" ? "STORE" : "HEAD" };
}

/** For admin pages: the admin and their store context. */
export async function requireAdminContext() {
  const user = await requireAdmin();
  return { user, ctx: await getAdminContext(user.id) };
}

/** For pages only a head admin may open (products, prices, categories, global settings, Jinn traces, Activity log): a store admin goes back to the dashboard. */
export async function requireHeadAdminContext() {
  const r = await requireAdminContext();
  if (r.ctx.level !== "HEAD") redirect("/admin");
  return r;
}

/** The stores whose customers and tickets this admin may see: all of them for a head admin (null), their own for a store admin. */
export const storeScope = (ctx: AdminContext): number[] | null => (ctx.level === "HEAD" ? null : ctx.stores.map((s) => s.id));

/** For admin API routes: a response to return when the caller is not an admin, otherwise the admin and store. `head: true` also needs a head admin. */
export async function adminApiGuard(opts: { head?: boolean } = {}): Promise<{ user: { id: number; email: string }; ctx: AdminContext } | NextResponse> {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please log in." }, { status: 401 });
  if (user.role !== "ADMIN") return NextResponse.json({ error: "Admins only." }, { status: 403 });
  const ctx = await getAdminContext(user.id);
  if (opts.head && ctx.level !== "HEAD") return NextResponse.json({ error: "Only a head admin can do this." }, { status: 403 });
  return { user, ctx };
}

/** An admin may only touch a store they are assigned to. */
export async function canManageStore(userId: number, storeId: number): Promise<boolean> {
  return (await prisma.storeAssignment.count({ where: { userId, darkStoreId: storeId } })) > 0;
}
