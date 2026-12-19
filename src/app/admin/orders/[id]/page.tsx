import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AdminOrderDetailView from "@/frontend/views/admin/AdminOrderDetailView";
import { can } from "@/shared/rules/permissions";
import { requirePermission } from "@/backend/auth/admin";
import { getAdminOrder } from "@/backend/services/admin/orders";

export const metadata: Metadata = { title: "Admin: order", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { ctx } = await requirePermission("orders.view");
  if (!ctx.current) return null;
  const id = Number((await params).id);
  const order = Number.isInteger(id) ? await getAdminOrder(ctx.stores.map((s) => s.id), id, can(ctx.permissions, "customers.contacts")) : null;
  if (!order) notFound();
  return <AdminOrderDetailView order={order} />;
}
