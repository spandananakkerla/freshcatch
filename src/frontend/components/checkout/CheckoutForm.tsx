"use client";

import BusyOverlay from "@/frontend/components/ui/BusyOverlay";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { formatRupees } from "@/shared/format";
import { BANKS, WALLET_LABELS, WALLET_PROVIDERS, type WalletProvider } from "@/shared/rules/payment";
import { checkCheckoutForm, type CheckoutField } from "@/shared/rules/checkout-form";
import { formatPhone } from "@/shared/rules/phone";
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
  /** Products today's board cannot cover: an order for today is blocked, one for tomorrow is fine. */
  shortToday?: string[];
  storeCity: string;
  totalPaise: number;
  itemsPaise: number;
  cleaningPaise: number;
  deliveryPaise: number;
  isDemo: boolean;
  accountPhone: string | null;
  gstPaise: number;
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

const sameCity = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const FIELD_ID: Record<CheckoutField, string> = { phone: "phone", slot: "slots", line1: "line1", city: "city", pincode: "pin", cardName: "cname", cardNumber: "cnum", cardExpiry: "cexp", cardCvv: "ccvv" };

/** A saved address in the store's city (the default one first); otherwise a new address is typed in (D-090). */
function pickAddress(addresses: SavedAddress[], storeCity: string): number | "new" {
  const here = addresses.filter((a) => sameCity(a.city, storeCity));
  return here.find((a) => a.isDefault)?.id ?? here[0]?.id ?? "new";
}

export default function CheckoutForm(p: Props) {
  const router = useRouter();
  const errRef = useRef<HTMLDivElement>(null);
  const [addrId, setAddrId] = useState<number | "new">(pickAddress(p.addresses, p.storeCity));
  const [addr, setAddr] = useState({ label: "Home", line1: "", area: "", city: p.storeCity, pincode: "" });
  // Home, Work or Other; "Other" may be given its own name.
  const [labelKind, setLabelKind] = useState<"Home" | "Work" | "Other">("Home");
  const [otherName, setOtherName] = useState("");
  // The number for the delivery: the chosen saved address's number, else the account's, else typed in.
  const savedPhone = (id: number | "new") => (id === "new" ? null : p.addresses.find((a) => a.id === id)?.phone ?? null);
  const [phone, setPhone] = useState(formatPhone(savedPhone(pickAddress(p.addresses, p.storeCity)) ?? p.accountPhone ?? ""));
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [geoMsg, setGeoMsg] = useState<string | null>(null);
  const [day, setDay] = useState<"today" | "tomorrow">(p.defaultDay);
  const [slotId, setSlotId] = useState<number | null>(p.defaultSlotId);
  const short = p.shortToday ?? [];
  const dayData = p.days.find((d) => d.key === day) ?? p.days[0];
  const today = p.days.find((d) => d.key === "today");
  const dayLong = (d: DayChoice) => new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" }).format(new Date(`${d.date}T00:00:00Z`));
  const [method, setMethod] = useState<Method>("CARD");
  const [card, setCard] = useState({ name: "", number: "", expiry: "", cvv: "" });
  const [wallet, setWallet] = useState<WalletProvider>("GPAY");
  const [bank, setBank] = useState<(typeof BANKS)[number]>("HDFC");
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState("");
  const [error, setError] = useState<{ text: string; cartLink: boolean } | null>(null);
  const [problems, setProblems] = useState<Partial<Record<CheckoutField, string>>>({});
  const clear = (f: CheckoutField) => setProblems((x) => { if (!x[f]) return x; const { [f]: _gone, ...rest } = x; return rest; });

  // When the store changes (the city in the header), reset only what depends on the store: the old error,
  // the day and slot, the chosen saved address and an untouched city. What the person typed is kept.
  const lastCity = useRef(p.storeCity);
  useEffect(() => {
    const was = lastCity.current;
    if (sameCity(was, p.storeCity)) return;
    lastCity.current = p.storeCity;
    setError(null);
    setProblems({});
    setDay(p.defaultDay);
    setSlotId(p.defaultSlotId);
    setAddrId(pickAddress(p.addresses, p.storeCity));
    setAddr((a) => (sameCity(a.city, was) ? { ...a, city: p.storeCity } : a));
  }, [p.storeCity, p.defaultDay, p.defaultSlotId, p.addresses]);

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
    // Check everything on this page first, so the server is only asked when the form is complete.
    const found = checkCheckoutForm({
      phone,
      slotChosen: slotId != null && dayData.slots.some((s) => s.templateId === slotId && s.status === "OPEN"),
      newAddress: addrId === "new" ? addr : null,
      card: method === "CARD" ? card : null,
    });
    if (found.length) {
      setProblems(Object.fromEntries(found.map((f) => [f.field, f.message])));
      requestAnimationFrame(() => document.getElementById(FIELD_ID[found[0].field])?.focus());
      return;
    }
    setProblems({});
    const label = labelKind === "Other" ? otherName.trim() || "Other" : labelKind;
    const address = addrId === "new" ? { ...addr, label, area: addr.area || undefined, ...(coords ?? {}) } : { id: addrId };
    const payment =
      method === "CARD" ? { method, name: card.name, cardNumber: card.number, expiry: card.expiry, cvv: card.cvv }
      : method === "WALLET" ? { method, provider: wallet }
      : method === "NETBANKING" ? { method, bank }
      : { method };
    if (day === "today" && short.length > 0) { setError({ text: `${short.join(", ")} ${short.length === 1 ? "is" : "are"} short today. Choose a slot for tomorrow, or reduce the quantity in your cart.`, cartLink: true }); return; }
    if (busy) return; // a second click must never place a second order
    setBusy(true);
    // Words that say what is happening, so the wait never looks like nothing is going on.
    setStage(method === "COD" ? "Placing your order..." : "Securing your payment...");
    const timers = [setTimeout(() => setStage("Confirming your order..."), 2500), setTimeout(() => setStage("Almost there..."), 6000)];
    let leaving = false;
    try {
      const res = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ address, phone, slotDay: day, slotTemplateId: slotId, payment }) });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        // Stay busy until the Order Placed page has arrived; the button must not flip back to "Pay" in between.
        leaving = true;
        setStage("Order placed. Opening your order...");
        router.push(`/orders/${data.orderId}?placed=1`);
        router.refresh();
        setTimeout(() => setBusy(false), 20_000); // safety net if the next page never arrives
        return;
      }
      if (res.status === 401) { router.push("/login?next=/checkout"); return; }
      fail(data.error ?? "We could not place your order. Please try again.", ["STOCK_CHANGED", "BELOW_MIN", "CART_CHANGED", "EMPTY_CART"].includes(data.code));
    } catch {
      fail("We could not reach the server. Please check your connection and try again.");
    } finally {
      timers.forEach(clearTimeout);
      if (!leaving) setBusy(false);
    }
  }
  function fail(text: string, cartLink = false) {
    setError({ text, cartLink });
    requestAnimationFrame(() => errRef.current?.focus());
  }

  const err = (f: CheckoutField) => (problems[f] ? <p className="status error" id={`${FIELD_ID[f]}-err`} style={{ margin: "4px 0 0" }}>{problems[f]}</p> : null);
  // Check one field as soon as the person leaves it, so a bad pincode or phone is shown at once, not only after Submit (D-111).
  function validateField(f: CheckoutField) {
    const found = checkCheckoutForm({ phone, slotChosen: true, newAddress: addrId === "new" ? addr : null, card: method === "CARD" ? card : null }).find((x) => x.field === f);
    setProblems((x) => {
      if (found) return { ...x, [f]: found.message };
      if (!x[f]) return x;
      const { [f]: _gone, ...rest } = x;
      return rest;
    });
  }
  const bad = (f: CheckoutField) => ({ "aria-invalid": problems[f] ? true : undefined, "aria-describedby": problems[f] ? `${FIELD_ID[f]}-err` : undefined, onBlur: () => validateField(f) }) as const;

  const placeLabel = method === "COD" ? `Place order · pay ${formatRupees(p.totalPaise)} on delivery` : `Pay ${formatRupees(p.totalPaise)}`;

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
          <div className="field" style={{ maxWidth: 340 }}>
            <label htmlFor="phone">Phone number for the delivery</label>
            <input id="phone" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => { setPhone(e.target.value); clear("phone"); }} placeholder="98765 43210" maxLength={16} required {...bad("phone")} aria-describedby={problems.phone ? "phone-err" : "phone-h"} />
            <span id="phone-h" className="hint">Our delivery partner may call this number.</span>
            {err("phone")}
          </div>
          {p.addresses.length > 0 && (
            <fieldset style={{ border: 0, padding: 0, margin: "0 0 12px" }}>
              <legend className="visually-hidden">Saved addresses</legend>
              <div className="opts" style={{ display: "grid" }}>
                {p.addresses.map((a) => (
                  <label key={a.id} className="opt">
                    <input type="radio" name="addr" value={a.id} checked={addrId === a.id} disabled={!sameCity(a.city, p.storeCity)} onChange={() => { setAddrId(a.id); if (a.phone) setPhone(formatPhone(a.phone)); }} />
                    {a.label}<small>{[a.line1, a.area, a.city, a.pincode].filter(Boolean).join(", ")}{!sameCity(a.city, p.storeCity) ? ` · we deliver to ${p.storeCity} from this store` : ""}</small>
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
                  <input id="line1" value={addr.line1} onChange={(e) => { setAddr({ ...addr, line1: e.target.value }); clear("line1"); }} autoComplete="address-line1" required {...bad("line1")} />{err("line1")}</div>
                <div className="field span2"><label htmlFor="area">Area or landmark (optional)</label>
                  <input id="area" value={addr.area} onChange={(e) => setAddr({ ...addr, area: e.target.value })} autoComplete="address-line2" /></div>
                <div className="field"><label htmlFor="city">City</label>
                  <input id="city" value={addr.city} onChange={(e) => { setAddr({ ...addr, city: e.target.value }); clear("city"); }} autoComplete="address-level2" required {...bad("city")} />{err("city")}</div>
                <div className="field"><label htmlFor="pin">Pincode</label>
                  <input id="pin" value={addr.pincode} onChange={(e) => { setAddr({ ...addr, pincode: e.target.value.replace(/\D/g, "").slice(0, 6) }); clear("pincode"); }} inputMode="numeric" autoComplete="postal-code" required {...bad("pincode")} />{err("pincode")}</div>

                <div className="field span2">
                  <span className="lbl" id="saveas-l">Save this address as</span>
                  <div role="group" aria-labelledby="saveas-l" style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                    {(["Home", "Work", "Other"] as const).map((l) => <button key={l} type="button" className={`chip${labelKind === l ? " on" : ""}`} aria-pressed={labelKind === l} onClick={() => setLabelKind(l)}>{l}</button>)}
                    {labelKind === "Other" && <input id="othername" value={otherName} onChange={(e) => setOtherName(e.target.value)} maxLength={20} placeholder="Name this address (optional)" aria-label="Name for this address" style={{ flex: "1 1 180px", minWidth: 0 }} />}
                  </div>
                </div>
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
                  onChange={() => { setDay(d.key); setSlotId(d.slots.find((s) => s.status === "OPEN")?.templateId ?? null); clear("slot"); }} />
                {d.word}, {dayLong(d)}
                <small>{d.hasOpen ? "Slots available" : "No slots left"}</small>
              </label>
            ))}
          </div>
          {day === "today" && short.length > 0 && <p className="status error" role="status" style={{ marginBottom: 10 }}>Short today: {short.join(", ")}. Choose tomorrow, or reduce the quantity in your cart.</p>}
          {day === "tomorrow" && <p className="hint" style={{ marginBottom: 10 }}>Tomorrow&apos;s orders are packed from tomorrow&apos;s fresh catch. Your order helps us plan how much to bring in.</p>}
          {dayData.slots.length === 0 ? <p className="status error">No delivery slots are set up for this store.</p> : (
            <fieldset id="slots" tabIndex={-1} style={{ border: 0, padding: 0, margin: 0, outline: "none" }}>
              <legend className="visually-hidden">Choose a delivery slot for {dayData.word.toLowerCase()}</legend>
              <div className="opts">
                {dayData.slots.map((s) => (
                  <label key={s.templateId} className="opt">
                    <input type="radio" name="slot" value={s.templateId} checked={slotId === s.templateId} disabled={s.status !== "OPEN"} onChange={() => { setSlotId(s.templateId); clear("slot"); }} />
                    {s.label}
                    <small>{s.status === "FULL" ? "Full" : s.status === "CLOSED" ? "Closed" : `${s.placesLeft} ${s.placesLeft === 1 ? "place" : "places"} left`}</small>
                  </label>
                ))}
              </div>
              {err("slot")}
            </fieldset>
          )}
        </section>

        <section className="card pad" aria-labelledby="pay-h">
          <h2 id="pay-h" style={{ fontSize: 22, marginBottom: 4 }}>3. Payment</h2>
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
                <input id="cname" value={card.name} onChange={(e) => { setCard({ ...card, name: e.target.value }); clear("cardName"); }} autoComplete="cc-name" {...bad("cardName")} />{err("cardName")}</div>
              <div className="field span2"><label htmlFor="cnum">Card number</label>
                <input id="cnum" value={card.number} onChange={(e) => { setCard({ ...card, number: groupCard(e.target.value) }); clear("cardNumber"); }} inputMode="numeric" autoComplete="cc-number" placeholder="4111 1111 1111 1111" {...bad("cardNumber")} />{err("cardNumber")}</div>
              <div className="field"><label htmlFor="cexp">Expiry (MM/YY)</label>
                <input id="cexp" value={card.expiry} onChange={(e) => { setCard({ ...card, expiry: fixExpiry(e.target.value) }); clear("cardExpiry"); }} inputMode="numeric" autoComplete="cc-exp" placeholder="12/30" {...bad("cardExpiry")} />{err("cardExpiry")}</div>
              <div className="field"><label htmlFor="ccvv">CVV</label>
                <input id="ccvv" type="password" value={card.cvv} onChange={(e) => { setCard({ ...card, cvv: e.target.value.replace(/\D/g, "").slice(0, 4) }); clear("cardCvv"); }} inputMode="numeric" autoComplete="cc-csc" {...bad("cardCvv")} />{err("cardCvv")}</div>
              <p className="hint span2">We never store the card number.</p>
            </div>
          )}
          {method === "WALLET" && (
            <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
              <legend className="lbl" style={{ marginBottom: 8 }}>Choose a wallet</legend>
              <div className="opts">{WALLET_PROVIDERS.map((w) => <label key={w} className="opt"><input type="radio" name="wallet" checked={wallet === w} onChange={() => setWallet(w)} />{WALLET_LABELS[w]}</label>)}</div>
            </fieldset>
          )}
          {method === "NETBANKING" && (
            <div className="field" style={{ maxWidth: 320 }}><label htmlFor="bank">Choose your bank</label>
              <select id="bank" value={bank} onChange={(e) => setBank(e.target.value as (typeof BANKS)[number])}>{BANKS.map((b) => <option key={b} value={b}>{b} Bank</option>)}</select>
            </div>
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
        {p.gstPaise > 0 && <p className="hint" style={{ marginTop: 6 }}>Total includes GST of {formatRupees(p.gstPaise)}.</p>}
        <p className="hint" style={{ margin: "8px 0 14px" }}>Your price is fixed now. If we pack a little over, you are not charged more.</p>
        <button type="submit" className="btn cta wide" disabled={busy}>{placeLabel}</button>
        {busy && <BusyOverlay label={stage} hint="Please do not close or refresh this page." />}
        <p style={{ marginTop: 12 }}><Link href="/cart" className="lk">Back to cart</Link></p>
      </aside>
    </form>
  );
}
