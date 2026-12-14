"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { formatRupees } from "@/shared/format";
import { BANKS, DECLINED_TEST_CARD, SUCCESS_TEST_CARD, WALLET_LABELS, WALLET_PROVIDERS, type WalletProvider } from "@/shared/rules/payment";
import { PinIcon } from "@/frontend/components/ui/ProductIcon";

import type { SavedAddress } from "@/shared/types/orders";
export type { SavedAddress };
export interface SlotChoice { templateId: number; label: string; status: "OPEN" | "FULL" | "CLOSED"; placesLeft: number }
export interface DayChoice { key: "today" | "tomorrow"; word: "Today" | "Tomorrow"; date: string; hasOpen: boolean; slots: SlotChoice[] }
interface Props {
  addresses: SavedAddress[];
  days: DayChoice[];
  defaultDay: "today" | "tomorrow";
  defaultSlotId: number | null;
  storeCity: string;
  totalPaise: number;
  itemsPaise: number;
  cleaningPaise: number;
  deliveryPaise: number;
  isDemo: boolean;
}
type Method = "CARD" | "WALLET" | "NETBANKING" | "COD";
const METHOD_LABEL: Record<Method, string> = { CARD: "Card", WALLET: "Wallet", NETBANKING: "Netbanking", COD: "Cash on delivery" };

function groupCard(v: string) {
  return v.replace(/\D/g, "").slice(0, 19).replace(/(.{4})/g, "$1 ").trim();
}
function fixExpiry(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
}

export default function CheckoutForm(p: Props) {
  const router = useRouter();
  const errRef = useRef<HTMLDivElement>(null);
  const [addrId, setAddrId] = useState<number | "new">(p.addresses.find((a) => a.isDefault)?.id ?? p.addresses[0]?.id ?? "new");
  const [addr, setAddr] = useState({ label: "Home", line1: "", area: "", city: p.storeCity, pincode: "" });
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [geoMsg, setGeoMsg] = useState<string | null>(null);
  const [day, setDay] = useState<"today" | "tomorrow">(p.defaultDay);
  const [slotId, setSlotId] = useState<number | null>(p.defaultSlotId);
  const dayData = p.days.find((d) => d.key === day) ?? p.days[0];
  const today = p.days.find((d) => d.key === "today");
  const dayLong = (d: DayChoice) => new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" }).format(new Date(`${d.date}T00:00:00Z`));
  const [method, setMethod] = useState<Method>("CARD");
  const [card, setCard] = useState({ name: "", number: "", expiry: "", cvv: "" });
  const [wallet, setWallet] = useState<WalletProvider>("GPAY");
  const [bank, setBank] = useState<(typeof BANKS)[number]>("HDFC");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ text: string; cartLink: boolean } | null>(null);

  function useMyLocation() {
    if (!("geolocation" in navigator)) { setGeoMsg("Your browser does not support location. Please type your city and pincode."); return; }
    setGeoMsg("Finding your location...");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await fetch("/api/geocode", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lat: pos.coords.latitude, lng: pos.coords.longitude }) });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error);
          setAddr((a) => ({ ...a, city: data.city ?? a.city, pincode: (data.pincode ?? a.pincode).replace(/\D/g, "").slice(0, 6) }));
          setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          setGeoMsg(`Filled in ${[data.city, data.pincode].filter(Boolean).join(", ")}. Please add your house or street.`);
        } catch (e) {
          setGeoMsg(e instanceof Error && e.message ? e.message : "We could not look up your address. Please type it in.");
        }
      },
      (err) => setGeoMsg(err.code === err.PERMISSION_DENIED ? "Location permission was denied. Please type your city and pincode." : "We could not get your location. Please type your city and pincode."),
      { timeout: 10000, maximumAge: 5 * 60_000 },
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (slotId == null) return fail("Please choose a delivery slot.");
    const address = addrId === "new" ? { ...addr, area: addr.area || undefined, ...(coords ?? {}) } : { id: addrId };
    const payment =
      method === "CARD" ? { method, name: card.name, cardNumber: card.number, expiry: card.expiry, cvv: card.cvv }
      : method === "WALLET" ? { method, provider: wallet }
      : method === "NETBANKING" ? { method, bank }
      : { method };
    setBusy(true);
    try {
      const res = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ address, slotDay: day, slotTemplateId: slotId, payment }) });
      const data = await res.json().catch(() => ({}));
      if (res.ok) { router.push(`/orders/${data.orderId}?placed=1`); router.refresh(); return; }
      if (res.status === 401) { router.push("/login?next=/checkout"); return; }
      fail(data.error ?? "We could not place your order. Please try again.", ["STOCK_CHANGED", "BELOW_MIN", "CART_CHANGED", "EMPTY_CART"].includes(data.code));
    } finally {
      setBusy(false);
    }
  }
  function fail(text: string, cartLink = false) {
    setError({ text, cartLink });
    requestAnimationFrame(() => errRef.current?.focus());
  }

  const placeLabel = method === "COD" ? `Place order · pay ${formatRupees(p.totalPaise)} on delivery` : `Pay ${formatRupees(p.totalPaise)} (test)`;

  return (
    <form onSubmit={submit} className="grid2" noValidate>
      <div style={{ display: "grid", gap: 20 }}>
        {error && (
          <div ref={errRef} tabIndex={-1} role="alert" className="error-summary">
            {error.text} {error.cartLink && <Link href="/cart" className="lk">Back to cart</Link>}
          </div>
        )}

        <section className="card pad" aria-labelledby="addr-h">
          <h2 id="addr-h" style={{ fontSize: 22, marginBottom: 12 }}>1. Delivery address</h2>
          {p.addresses.length > 0 && (
            <fieldset style={{ border: 0, padding: 0, margin: "0 0 12px" }}>
              <legend className="visually-hidden">Saved addresses</legend>
              <div className="opts" style={{ display: "grid" }}>
                {p.addresses.map((a) => (
                  <label key={a.id} className="opt">
                    <input type="radio" name="addr" value={a.id} checked={addrId === a.id} onChange={() => setAddrId(a.id)} />
                    {a.label}<small>{[a.line1, a.area, a.city, a.pincode].filter(Boolean).join(", ")}</small>
                  </label>
                ))}
                <label className="opt">
                  <input type="radio" name="addr" checked={addrId === "new"} onChange={() => setAddrId("new")} />
                  Use a new address
                </label>
              </div>
            </fieldset>
          )}
          {addrId === "new" && (
            <div style={{ display: "grid", gap: 12 }}>
              <div><button type="button" className="btn out sm2" onClick={useMyLocation}><PinIcon /> Use my location</button>
                <div role="status" aria-live="polite">{geoMsg && <p className="hint" style={{ marginTop: 6 }}>{geoMsg}</p>}</div></div>
              <div className="form2">
                <div className="field span2"><label htmlFor="line1">House, flat and street</label>
                  <input id="line1" value={addr.line1} onChange={(e) => setAddr({ ...addr, line1: e.target.value })} autoComplete="address-line1" required /></div>
                <div className="field"><label htmlFor="area">Area or landmark (optional)</label>
                  <input id="area" value={addr.area} onChange={(e) => setAddr({ ...addr, area: e.target.value })} autoComplete="address-line2" /></div>
                <div className="field"><label htmlFor="label">Save as</label>
                  <input id="label" value={addr.label} onChange={(e) => setAddr({ ...addr, label: e.target.value })} maxLength={20} /></div>
                <div className="field"><label htmlFor="city">City</label>
                  <input id="city" value={addr.city} onChange={(e) => setAddr({ ...addr, city: e.target.value })} autoComplete="address-level2" required /></div>
                <div className="field"><label htmlFor="pin">Pincode</label>
                  <input id="pin" value={addr.pincode} onChange={(e) => setAddr({ ...addr, pincode: e.target.value.replace(/\D/g, "").slice(0, 6) })} inputMode="numeric" autoComplete="postal-code" required /></div>
              </div>
            </div>
          )}
        </section>

        <section className="card pad" aria-labelledby="slot-h">
          <h2 id="slot-h" style={{ fontSize: 22, marginBottom: 4 }}>2. Delivery day and slot</h2>
          {today && !today.hasOpen && <p className="banner" style={{ margin: "6px 0 10px" }}>Today&apos;s delivery slots are over. Choose a slot for tomorrow.</p>}
          <div className="opts" role="radiogroup" aria-label="Delivery day" style={{ marginBottom: 12 }}>
            {p.days.map((d) => (
              <label key={d.key} className="opt">
                <input type="radio" name="day" value={d.key} checked={day === d.key} disabled={d.key === "today" && !d.hasOpen}
                  onChange={() => { setDay(d.key); setSlotId(d.slots.find((s) => s.status === "OPEN")?.templateId ?? null); }} />
                {d.word}, {dayLong(d)}
                <small>{d.hasOpen ? "Slots available" : "No slots left"}</small>
              </label>
            ))}
          </div>
          {day === "tomorrow" && <p className="hint" style={{ marginBottom: 10 }}>Tomorrow&apos;s orders are packed from tomorrow&apos;s fresh catch. Your order helps us plan how much to bring in.</p>}
          {dayData.slots.length === 0 ? <p className="status error">No delivery slots are set up for this store.</p> : (
            <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
              <legend className="visually-hidden">Choose a delivery slot for {dayData.word.toLowerCase()}</legend>
              <div className="opts">
                {dayData.slots.map((s) => (
                  <label key={s.templateId} className="opt">
                    <input type="radio" name="slot" value={s.templateId} checked={slotId === s.templateId} disabled={s.status !== "OPEN"} onChange={() => setSlotId(s.templateId)} />
                    {s.label}
                    <small>{s.status === "FULL" ? "Full" : s.status === "CLOSED" ? "Closed" : `${s.placesLeft} ${s.placesLeft === 1 ? "place" : "places"} left`}</small>
                  </label>
                ))}
              </div>
            </fieldset>
          )}
        </section>

        <section className="card pad" aria-labelledby="pay-h">
          <h2 id="pay-h" style={{ fontSize: 22, marginBottom: 4 }}>3. Payment</h2>
          <p className="banner" style={{ margin: "8px 0 12px" }}>Test payment: no real money is charged. Never enter a real card number.</p>
          <fieldset style={{ border: 0, padding: 0, margin: "0 0 14px" }}>
            <legend className="visually-hidden">Payment method</legend>
            <div className="opts">
              {(Object.keys(METHOD_LABEL) as Method[]).map((m) => (
                <label key={m} className="opt"><input type="radio" name="method" checked={method === m} onChange={() => setMethod(m)} />{METHOD_LABEL[m]}</label>
              ))}
            </div>
          </fieldset>

          {method === "CARD" && (
            <div className="form2">
              <div className="field span2"><label htmlFor="cname">Name on card</label>
                <input id="cname" value={card.name} onChange={(e) => setCard({ ...card, name: e.target.value })} autoComplete="cc-name" /></div>
              <div className="field span2"><label htmlFor="cnum">Card number</label>
                <input id="cnum" value={card.number} onChange={(e) => setCard({ ...card, number: groupCard(e.target.value) })} inputMode="numeric" autoComplete="cc-number" placeholder="4111 1111 1111 1111" /></div>
              <div className="field"><label htmlFor="cexp">Expiry (MM/YY)</label>
                <input id="cexp" value={card.expiry} onChange={(e) => setCard({ ...card, expiry: fixExpiry(e.target.value) })} inputMode="numeric" autoComplete="cc-exp" placeholder="12/30" /></div>
              <div className="field"><label htmlFor="ccvv">CVV</label>
                <input id="ccvv" type="password" value={card.cvv} onChange={(e) => setCard({ ...card, cvv: e.target.value.replace(/\D/g, "").slice(0, 4) })} inputMode="numeric" autoComplete="cc-csc" /></div>
              <p className="hint span2">Test cards: {SUCCESS_TEST_CARD.replace(/(.{4})/g, "$1 ").trim()} succeeds, {DECLINED_TEST_CARD.replace(/(.{4})/g, "$1 ").trim()} is declined. Use any future expiry and any CVV. We never store the card number.</p>
            </div>
          )}
          {method === "WALLET" && (
            <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
              <legend className="lbl" style={{ marginBottom: 8 }}>Choose a wallet</legend>
              <div className="opts">{WALLET_PROVIDERS.map((w) => <label key={w} className="opt"><input type="radio" name="wallet" checked={wallet === w} onChange={() => setWallet(w)} />{WALLET_LABELS[w]}</label>)}</div>
              <p className="hint" style={{ marginTop: 8 }}>In this demo the wallet approves instantly.</p>
            </fieldset>
          )}
          {method === "NETBANKING" && (
            <div className="field" style={{ maxWidth: 320 }}><label htmlFor="bank">Choose your bank</label>
              <select id="bank" value={bank} onChange={(e) => setBank(e.target.value as (typeof BANKS)[number])}>{BANKS.map((b) => <option key={b} value={b}>{b} Bank</option>)}</select>
              <p className="hint">In this demo the bank approves instantly.</p></div>
          )}
          {method === "COD" && <p className="hint">Pay in cash when your order arrives. Please keep the exact amount ready.</p>}
        </section>
      </div>

      <aside className="card pad sticky" style={{ position: "sticky", top: 90 }} aria-labelledby="osum-h">
        <h2 id="osum-h" style={{ fontSize: 22, marginBottom: 12 }}>Order summary</h2>
        <dl className="sumlist">
          <div><dt>Items</dt><dd>{formatRupees(p.itemsPaise)}</dd></div>
          {p.cleaningPaise > 0 && <div><dt>Clean and scale</dt><dd>{formatRupees(p.cleaningPaise)}</dd></div>}
          <div><dt>Delivery</dt><dd>{formatRupees(p.deliveryPaise)}</dd></div>
          <div className="tot"><dt>Total</dt><dd>{formatRupees(p.totalPaise)}</dd></div>
        </dl>
        <p className="hint" style={{ margin: "8px 0 14px" }}>Your price is fixed now. If we pack a little over, you are not charged more.{p.isDemo ? " This is a demo order: no real payment or delivery." : ""}</p>
        <button type="submit" className="btn cta wide" disabled={busy || slotId == null}>{busy ? "Placing your order..." : placeLabel}</button>
        <p style={{ marginTop: 12 }}><Link href="/cart" className="lk">Back to cart</Link></p>
      </aside>
    </form>
  );
}
