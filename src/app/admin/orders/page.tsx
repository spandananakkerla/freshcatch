import type { Metadata } from "next";
import AdminOrdersView from "@/frontend/views/admin/AdminOrdersView";
import { requireAdminContext } from "@/backend/auth/admin";
import { listAdminOrders } from "@/backend/services/admin/orders";
import { STATUS_LABEL, type OrderStatusKey } from "@/shared/order-labels";

export const metadata: Metadata = { title: "Admin: orders", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<{ day?: string; status?: string }> }) {
  const { ctx } = await requireAdminContext();
  if (!ctx.current) return null;
  const sp = await searchParams;
  const day = sp.day === "tomorrow" || sp.day === "all" ? sp.day : "today";
  const status = sp.status && sp.status in STATUS_LABEL ? (sp.status as OrderStatusKey) : null;
  return <AdminOrdersView orders={await listAdminOrders(ctx.current.id, { day, status: status ?? undefined })} day={day} status={status} />;
}
