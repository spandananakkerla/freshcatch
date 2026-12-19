import type { Metadata } from "next";
import AdminPayablesView from "@/frontend/views/admin/AdminPayablesView";
import { requirePermission } from "@/backend/auth/admin";
import { prisma } from "@/backend/db/client";
import { listInvoices } from "@/backend/services/admin/payables";
import { pageLimit } from "@/shared/rules/paging";

export const metadata: Metadata = { title: "Admin: supplier invoices", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminPayablesPage({ searchParams }: { searchParams: Promise<{ show?: string; limit?: string }> }) {
  const { ctx } = await requirePermission("payables.manage");
  if (!ctx.current) return null;
  const q = await searchParams;
  const filter = q.show === "open" ? "open" : "all";
  const limit = pageLimit(q.limit, 15);
  const [list, suppliers, pos] = await Promise.all([
    listInvoices(ctx.current.id, filter, limit),
    prisma.supplier.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, paymentTermsDays: true } }),
    prisma.purchaseOrder.findMany({ where: { darkStoreId: ctx.current.id, status: { not: "CANCELLED" } }, orderBy: { id: "desc" }, take: 40, select: { id: true, supplierId: true, status: true } }),
  ]);
  return <AdminPayablesView rows={list.rows} total={list.total} summary={list.summary} filter={filter} limit={limit} suppliers={suppliers} pos={pos} storeName={ctx.current.name} />;
}
