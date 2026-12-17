import type { Metadata } from "next";
import { redirect } from "next/navigation";
import CheckoutPageView from "@/frontend/views/CheckoutPageView";
import { requireUser } from "@/backend/auth/session";
import { TRACKING_MODE } from "@/backend/config";
import { getCartView } from "@/backend/services/cart";
import { getGstRates } from "@/backend/services/gst";
import { gstBreakdown } from "@/shared/rules/gst";
import { listAddressesForUser } from "@/backend/services/orders";
import { getSlotDays } from "@/backend/services/slots";
import { getStoreChoice } from "@/backend/services/store";

export const metadata: Metadata = { title: "Checkout", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const user = await requireUser("/checkout");
  const { store } = await getStoreChoice();
  const isDemo = TRACKING_MODE === "demo";
  if (!store) return <CheckoutPageView store={null} addresses={[]} slots={null} totals={null} isDemo={isDemo} />;

  const cart = await getCartView(user.id, store);
  if (!cart.canCheckout) redirect("/cart"); // empty, sold out, or below the minimum: fix it in the cart first
  const [slots, addresses, rates] = await Promise.all([getSlotDays(store.id), listAddressesForUser(user.id), getGstRates()]);
  const gst = gstBreakdown({ items: cart.lines.map((l) => ({ description: l.name, category: l.category, amountPaise: l.weightPaise })), cleaningPaise: cart.totals.cleaningPaise, deliveryPaise: cart.totals.deliveryFeePaise, itemsPercent: rates.itemsPercent, feesPercent: rates.feesPercent });

  return (
    <CheckoutPageView
      store={{ name: store.name, city: store.city }}
      addresses={addresses}
      slots={slots}
      totals={{ itemsPaise: cart.totals.weightPaise, cleaningPaise: cart.totals.cleaningPaise, deliveryPaise: cart.totals.deliveryFeePaise, totalPaise: cart.totals.totalPaise }}
      isDemo={isDemo}
      shortToday={cart.shortToday}
      accountPhone={user.phone}
      gstPaise={gst.totals.gstPaise}
    />
  );
}
