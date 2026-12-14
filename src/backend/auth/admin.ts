import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getCurrentUser, requireAdmin } from "@/backend/auth/session";
import { prisma } from "@/backend/db/client";
import type { AdminContext, AdminStore } from "@/shared/types/admin";

export const ADMIN_STORE_COOKIE = "fc_admin_store";

/** The stores this admin may manage (D-061) and the one they are working in now. */
export async function getAdminContext(userId: number): Promise<AdminContext> {
  const rows = await prisma.storeAssignment.findMany({ where: { userId }, include: { darkStore: true }, orderBy: { darkStoreId: "asc" } });
  const stores: AdminStore[] = rows.map((r) => ({ id: r.darkStore.id, name: r.darkStore.name, city: r.darkStore.city }));
  const wanted = Number((await cookies()).get(ADMIN_STORE_COOKIE)?.value);
  const current = stores.find((s) => s.id === wanted) ?? stores[0] ?? null;
  return { stores, current };
}

/** For admin pages: the admin and their store context. */
export async function requireAdminContext() {
  const user = await requireAdmin();
  return { user, ctx: await getAdminContext(user.id) };
}

/** For admin API routes: a response to return when the caller is not an admin, otherwise the admin and store. */
export async function adminApiGuard(): Promise<{ user: { id: number; email: string }; ctx: AdminContext } | NextResponse> {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please log in." }, { status: 401 });
  if (user.role !== "ADMIN") return NextResponse.json({ error: "Admins only." }, { status: 403 });
  return { user, ctx: await getAdminContext(user.id) };
}

/** An admin may only touch a store they are assigned to. */
export async function canManageStore(userId: number, storeId: number): Promise<boolean> {
  return (await prisma.storeAssignment.count({ where: { userId, darkStoreId: storeId } })) > 0;
}
