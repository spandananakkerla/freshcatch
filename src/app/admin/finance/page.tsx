import type { Metadata } from "next";
import AdminFinanceView from "@/frontend/views/admin/AdminFinanceView";
import { requirePermission } from "@/backend/auth/admin";
import { can } from "@/shared/rules/permissions";
import { gstReport, marginReport, paymentsLedger } from "@/backend/services/admin/finance";
import { pageLimit } from "@/shared/rules/paging";

export const metadata: Metadata = { title: "Admin: payments and GST", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminFinancePage({ searchParams }: { searchParams: Promise<{ tab?: string; days?: string; scope?: string; limit?: string }> }) {
  const { ctx } = await requirePermission("finance.view");
  if (!ctx.current) return null;
  const q = await searchParams;
  const canCost = can(ctx.permissions, "costs.view");
  const tab = q.tab === "gst" ? "gst" : q.tab === "margin" && canCost ? "margin" : "payments";
  const days = [7, 30, 90].includes(Number(q.days)) ? Number(q.days) : 30;
  const canAll = ctx.stores.length > 1, all = canAll && q.scope === "all";
  const storeIds = all ? ctx.stores.map((s) => s.id) : [ctx.current.id];
  const limit = pageLimit(q.limit, 25);
  const names = ctx.stores.filter((s) => storeIds.includes(s.id)).map((s) => s.name);
  if (tab === "margin") return <AdminFinanceView tab="margin" days={days} all={all} canAll={canAll} canCost={canCost} limit={limit} names={names} margin={await marginReport(storeIds, days)} />;
  if (tab === "gst") return <AdminFinanceView tab="gst" days={days} all={all} canAll={canAll} canCost={canCost} limit={limit} names={names} report={await gstReport(storeIds, days)} />;
  return <AdminFinanceView tab="payments" days={days} all={all} canAll={canAll} canCost={canCost} limit={limit} names={names} ledger={await paymentsLedger(storeIds, days, limit)} />;
}
