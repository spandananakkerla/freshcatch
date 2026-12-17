import Link from "next/link";
import CheckoutForm from "@/frontend/components/checkout/CheckoutForm";
import LocationRequired from "@/frontend/components/layout/LocationRequired";
import type { SavedAddress } from "@/shared/types/orders";
import type { SlotDays } from "@/shared/types/slots";

interface Props {
  /** null when no location is chosen. */
  store: { name: string; city: string } | null;
  addresses: SavedAddress[];
  slots: SlotDays | null;
  totals: { itemsPaise: number; cleaningPaise: number; deliveryPaise: number; totalPaise: number } | null;
  isDemo: boolean;
  shortToday?: string[];
  accountPhone?: string | null;
  gstPaise?: number;
}

export default function CheckoutPageView({ store, addresses, slots, totals, isDemo, shortToday = [], accountPhone, gstPaise }: Props) {
  if (!store || !slots || !totals) {
    return (
      <div className="in page">
        <LocationRequired headingLevel={1} title="Checkout" text="Set your delivery location so we can check stock and show delivery slots." />
      </div>
    );
  }
  const tomorrowFirst = shortToday.length > 0 ? slots.days.find((d) => d.key === "tomorrow")?.slots.find((s) => s.status === "OPEN") : undefined;
  return (
    <div className="in page">
      <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link> › <Link href="/cart">Cart</Link> › <span aria-current="page">Checkout</span></nav>
      <div className="ttl"><h1>Checkout</h1><p>Delivering from {store.name}</p></div>
      <div style={{ marginTop: 18 }}>
        <CheckoutForm
          addresses={addresses}
          days={slots.days.map((d) => ({ key: d.key, word: d.word, date: d.date, hasOpen: d.hasOpen, slots: d.slots.map((x) => ({ templateId: x.templateId, label: x.label, status: x.status, placesLeft: x.placesLeft })) }))}
          // When today's stock cannot cover the cart, start on tomorrow's first open slot.
          defaultDay={tomorrowFirst ? "tomorrow" : slots.next?.day ?? "tomorrow"}
          defaultSlotId={tomorrowFirst ? tomorrowFirst.templateId : slots.next?.slot.templateId ?? null}
          shortToday={shortToday}
          storeCity={store.city}
          itemsPaise={totals.itemsPaise}
          cleaningPaise={totals.cleaningPaise}
          deliveryPaise={totals.deliveryPaise}
          totalPaise={totals.totalPaise}
          isDemo={isDemo}
          accountPhone={accountPhone ?? null}
          gstPaise={gstPaise ?? 0}
        />
      </div>
    </div>
  );
}
