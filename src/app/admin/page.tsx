import type { Metadata } from "next";
import AdminDashboardView from "@/frontend/views/admin/AdminDashboardView";
import { requireAdminContext, storeScope } from "@/backend/auth/admin";
import { getDashboard } from "@/backend/services/admin/dashboard";

export const metadata: Metadata = { title: "Admin dashboard", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const { user, ctx } = await requireAdminContext();
  if (!ctx.current) return null; // the shell explains that no store is assigned
  return <AdminDashboardView data={await getDashboard(ctx.current.id, storeScope(ctx))} storeName={ctx.current.name} email={user.email} perms={ctx.permissions} denied={(await searchParams).denied === "1"} roleName={ctx.roleName} />;
}
