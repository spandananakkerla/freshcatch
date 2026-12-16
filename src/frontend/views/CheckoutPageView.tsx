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
  accountPhone?: string | null;
  gstPaise?: number;
}

export default function CheckoutPageView({ store, addresses, slots, totals, isDemo, accountPhone, gstPaise }: Props) {
  if (!store || !slots || !totals) {
    return (
      <div className="in page">
        <LocationRequired headingLevel={1} title="Checkout" text="Set your delivery location so we can check stock and show delivery slots." />
      </div>
    );
  }
  return (
    <div className="in page">
      <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link> › <Link href="/cart">Cart</Link> › <span aria-current="page">Checkout</span></nav>
      <div className="ttl"><h1>Checkout</h1><p>Delivering from {store.name}</p></div>
      <div style={{ marginTop: 18 }}>
        <CheckoutForm
          addresses={addresses}
          days={slots.days.map((d) => ({ key: d.key, word: d.word, date: d.date, hasOpen: d.hasOpen, slots: d.slots.map((x) => ({ templateId: x.templateId, label: x.label, status: x.status, placesLeft: x.placesLeft })) }))}
          defaultDay={slots.next?.day ?? "tomorrow"}
          defaultSlotId={slots.next?.slot.templateId ?? null}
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
