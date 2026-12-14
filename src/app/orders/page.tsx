import type { Metadata } from "next";
import OrdersView from "@/frontend/views/OrdersView";
import { requireUser } from "@/backend/auth/session";
import { listOrdersForUser } from "@/backend/services/orders";

export const metadata: Metadata = { title: "Your orders", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const user = await requireUser("/orders");
  return <OrdersView orders={await listOrdersForUser(user.id)} />;
}
