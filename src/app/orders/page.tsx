import type { Metadata } from "next";
import OrdersView from "@/frontend/views/OrdersView";
import { requireUser } from "@/backend/auth/session";
import { listOrdersForUser } from "@/backend/services/orders";
import { pageLimit } from "@/shared/rules/paging";

export const metadata: Metadata = { title: "Your orders", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ limit?: string }> }) {
  const user = await requireUser("/orders");
  const limit = pageLimit((await searchParams).limit);
  const { orders, total } = await listOrdersForUser(user.id, limit);
  return <OrdersView orders={orders} total={total} limit={limit} />;
}
