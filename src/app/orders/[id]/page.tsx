import type { Metadata } from "next";
import { notFound } from "next/navigation";
import OrderDetailView from "@/frontend/views/OrderDetailView";
import { requireUser } from "@/backend/auth/session";
import { getOrderForUser } from "@/backend/services/orders";

export const metadata: Metadata = { title: "Order details", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function OrderPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ placed?: string }> }) {
  const { id } = await params;
  const { placed } = await searchParams;
  const orderId = Number(id);
  if (!Number.isInteger(orderId) || orderId <= 0) notFound();
  const user = await requireUser(`/orders/${id}`);
  const order = await getOrderForUser(user.id, orderId);
  if (!order) notFound(); // someone else's order looks exactly like a missing one
  return <OrderDetailView order={order} justPlaced={placed === "1"} />;
}
