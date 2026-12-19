import type { Metadata } from "next";
import AdminDashboardView from "@/frontend/views/admin/AdminDashboardView";
import { requireAdminContext, storeScope } from "@/backend/auth/admin";
import { can } from "@/shared/rules/permissions";
import { getInsights } from "@/backend/services/admin/insights";
import { getDashboard } from "@/backend/services/admin/dashboard";

export const metadata: Metadata = { title: "Admin dashboard", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ denied?: string; days?: string; scope?: string }> }) {
  const q = await searchParams;
  const { user, ctx } = await requireAdminContext();
  if (!ctx.current) return null; // the shell explains that no store is assigned
  const days = [7, 30, 90].includes(Number(q.days)) ? Number(q.days) : 30;
  const canAll = ctx.stores.length > 1;
  const all = canAll && q.scope === "all";
  const insights = can(ctx.permissions, "overview.revenue") ? await getInsights(all ? ctx.stores.map((x) => x.id) : [ctx.current.id], storeScope(ctx), days, can(ctx.permissions, "chats.view")) : null;
  return <AdminDashboardView data={await getDashboard(ctx.current.id, storeScope(ctx))} storeName={ctx.current.name} email={user.email} perms={ctx.permissions} denied={q.denied === "1"} roleName={ctx.roleName} insights={insights} days={days} all={all} canAll={canAll} />;
}
