import type { Metadata } from "next";
import AdminWastageView from "@/frontend/views/admin/AdminWastageView";
import { requirePermission } from "@/backend/auth/admin";
import { can } from "@/shared/rules/permissions";
import { wasteReport } from "@/backend/services/admin/wastage";

export const metadata: Metadata = { title: "Admin: wastage", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminWastagePage({ searchParams }: { searchParams: Promise<{ days?: string; scope?: string }> }) {
  const { ctx } = await requirePermission("stock.view");
  if (!ctx.current) return null;
  const q = await searchParams;
  const days = [7, 30, 90].includes(Number(q.days)) ? Number(q.days) : 30;
  const canAll = ctx.stores.length > 1, all = canAll && q.scope === "all";
  const ids = all ? ctx.stores.map((s) => s.id) : [ctx.current.id];
  return <AdminWastageView r={await wasteReport(ids, days, can(ctx.permissions, "costs.view"))} days={days} all={all} canAll={canAll} names={ctx.stores.filter((s) => ids.includes(s.id)).map((s) => s.name)} />;
}
