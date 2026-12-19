import type { Metadata } from "next";
import AdminOrdersView from "@/frontend/views/admin/AdminOrdersView";
import { requirePermission } from "@/backend/auth/admin";
import { listAdminOrders } from "@/backend/services/admin/orders";
import { STATUS_LABEL, type OrderStatusKey } from "@/shared/order-labels";
import { pageLimit } from "@/shared/rules/paging";

export const metadata: Metadata = { title: "Admin: orders", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<{ day?: string; status?: string; scope?: string; limit?: string }> }) {
  const { ctx } = await requirePermission("orders.view");
  if (!ctx.current) return null;
  const sp = await searchParams;
  const day = sp.day === "tomorrow" || sp.day === "all" ? sp.day : "today";
  const status = sp.status && sp.status in STATUS_LABEL ? (sp.status as OrderStatusKey) : null;
  // "All my stores" shows the orders of every store this admin is assigned to; "This store" only the one in the switcher.
  const scope = sp.scope === "all" && ctx.stores.length > 1 ? "all" : "this";
  const limit = pageLimit(sp.limit, 25);
  const storeIds = scope === "all" ? ctx.stores.map((s) => s.id) : [ctx.current.id];
  const { rows, total } = await listAdminOrders(storeIds, { day, status: status ?? undefined }, limit);
  return <AdminOrdersView orders={rows} total={total} day={day} status={status} scope={scope} canSeeAll={ctx.stores.length > 1} storeName={ctx.current.name} />;
}
