import type { Metadata } from "next";
import AdminPurchasingView from "@/frontend/views/admin/AdminPurchasingView";
import { requirePermission } from "@/backend/auth/admin";
import { listPurchaseOrders } from "@/backend/services/admin/purchasing";
import { receivingOptions } from "@/backend/services/admin/receiving";
import { can } from "@/shared/rules/permissions";
import { pageLimit } from "@/shared/rules/paging";

export const metadata: Metadata = { title: "Admin: purchase orders", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminPurchasingPage({ searchParams }: { searchParams: Promise<{ limit?: string }> }) {
  const { ctx } = await requirePermission("purchasing.manage");
  if (!ctx.current) return null;
  const limit = pageLimit((await searchParams).limit, 10);
  const cost = can(ctx.permissions, "costs.view");
  const [list, options] = await Promise.all([listPurchaseOrders(ctx.current.id, limit, cost), receivingOptions(ctx.current.id)]);
  return <AdminPurchasingView rows={list.rows} total={list.total} limit={limit} suppliers={options.suppliers} products={options.products} storeName={ctx.current.name} showCost={cost} />;
}
