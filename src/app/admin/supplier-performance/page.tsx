import type { Metadata } from "next";
import AdminSupplierPerformanceView from "@/frontend/views/admin/AdminSupplierPerformanceView";
import { requirePermission } from "@/backend/auth/admin";
import { getSupplierPerformance } from "@/backend/services/admin/procurement";

export const metadata: Metadata = { title: "Admin: supplier scores", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminSupplierPerformancePage({ searchParams }: { searchParams: Promise<{ days?: string; scope?: string }> }) {
  const { ctx } = await requirePermission("suppliers.manage");
  if (!ctx.current) return null;
  const q = await searchParams;
  const days = [30, 90, 180].includes(Number(q.days)) ? Number(q.days) : 90;
  const canAll = ctx.stores.length > 1, all = canAll && q.scope === "all";
  const ids = all ? ctx.stores.map((s) => s.id) : [ctx.current.id];
  return <AdminSupplierPerformanceView rows={await getSupplierPerformance(ids, days)} days={days} all={all} canAll={canAll} />;
}
