import type { Metadata } from "next";
import CartPageView from "@/frontend/views/CartPageView";
import { requireUser } from "@/backend/auth/session";
import { getCartView } from "@/backend/services/cart";
import { getStoreChoice } from "@/backend/services/store";

export const metadata: Metadata = { title: "Your cart", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function CartPage() {
  const user = await requireUser("/cart");
  const { store } = await getStoreChoice();
  const cart = await getCartView(user.id, store);
  return <CartPageView cart={cart} storeName={store?.name ?? null} />;
}
