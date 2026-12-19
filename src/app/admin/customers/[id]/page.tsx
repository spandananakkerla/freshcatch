import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AdminCustomerView from "@/frontend/views/admin/AdminCustomerView";
import { can } from "@/shared/rules/permissions";
import { requirePermission, storeScope } from "@/backend/auth/admin";
import { getCustomer } from "@/backend/services/admin/customers";
import { pageLimit } from "@/shared/rules/paging";

export const metadata: Metadata = { title: "Admin: customer", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminCustomerPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ limit?: string }> }) {
  const { ctx } = await requirePermission("customers.view");
  const id = Number((await params).id);
  const limit = pageLimit((await searchParams).limit);
  const found = Number.isInteger(id) && id > 0 ? await getCustomer(id, limit, storeScope(ctx), can(ctx.permissions, "customers.contacts")) : null;
  if (!found) notFound();
  return <AdminCustomerView customer={found.customer} totalOrders={found.totalOrders} storeIds={ctx.stores.map((s) => s.id)} />;
}
