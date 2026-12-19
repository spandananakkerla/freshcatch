import type { Metadata } from "next";
import AdminTraceView from "@/frontend/views/admin/AdminTraceView";
import { requirePermission } from "@/backend/auth/admin";
import { traceLots, traceOrder } from "@/backend/services/admin/traceability";

export const metadata: Metadata = { title: "Admin: traceability", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminTracePage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { ctx } = await requirePermission("stock.view");
  const q = ((await searchParams).q ?? "").trim().slice(0, 60);
  const ids = ctx.stores.map((s) => s.id);
  const isOrder = /^#?\d{1,9}$/.test(q);
  const order = q && isOrder ? await traceOrder(ids, Number(q.replace("#", ""))) : null;
  const lots = q && !isOrder ? await traceLots(ids, q) : [];
  return <AdminTraceView q={q} order={order} lots={lots} searched={!!q} isOrder={isOrder} />;
}
