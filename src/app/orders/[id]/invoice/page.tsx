import type { Metadata } from "next";
import { notFound } from "next/navigation";
import InvoiceView from "@/frontend/views/InvoiceView";
import { requireUser } from "@/backend/auth/session";
import { getOrderForUser } from "@/backend/services/orders";

export const metadata: Metadata = { title: "Invoice", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

// A printable invoice for one of the customer's own orders. Someone else's order looks exactly like a missing one.
export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const orderId = Number(id);
  if (!Number.isInteger(orderId) || orderId <= 0) notFound();
  const user = await requireUser(`/orders/${id}/invoice`);
  const order = await getOrderForUser(user.id, orderId);
  if (!order) notFound();
  return <InvoiceView order={order} customerName={user.name} />;
}
