"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import FishBusy from "@/frontend/components/ui/FishBusy";
import type { CutView, StockState } from "@/shared/types/catalogue";
import { formatRupees, formatWeight } from "@/shared/format";
import { cutLabel, type CategoryKey } from "@/shared/labels";
import { PACK_SIZES_G, grossForNetG, linePricePaise } from "@/shared/rules/weights";
import OpenLocationButton from "@/frontend/components/layout/OpenLocationButton";

interface Props {
  category: CategoryKey;
  slug: string;
  cuts: CutView[];
  stockState: StockState;
  loggedIn: boolean;
  cleaningFeePaise: number;
  /** When the page above shares the chosen cut (to change the picture), it passes it in and listens for changes. */
  cutId?: number;
  onCutChange?: (id: number) => void;
}

const pieceText = (n: number) => (n === 1 ? ", about 1 piece" : `, around ${n} pieces`);

export default function PurchasePanel({ category, slug, cuts, stockState, loggedIn, cleaningFeePaise, cutId: controlledCut, onCutChange }: Props) {
  const router = useRouter();
  const firstAvailable = cuts.find((c) => c.available) ?? cuts[0];
  const [ownCutId, setOwnCutId] = useState(firstAvailable.id);
  const cutId = controlledCut ?? ownCutId;
  const setCutId = (id: number) => { setOwnCutId(id); onCutChange?.(id); };
  const [netG, setNetG] = useState<number>(500);
  const [cleaning, setCleaning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refreshing, start] = useTransition();
  const [msg, setMsg] = useState<{ text: string; error: boolean; link?: boolean } | null>(null);

  const cut = cuts.find((c) => c.id === cutId) ?? firstAvailable;
  const noStore = stockState === "UNKNOWN";
  const soldOut = !noStore && (stockState === "SOLD_OUT" || !cut.available);
  // When today's stock is gone the order is for tomorrow, which today's board does not limit, so every pack size can be chosen.
  const packOk = (g: number) => noStore || soldOut || g <= cut.maxNetG;
  // If the chosen pack is no longer possible for this cut, fall back to the largest pack that is.
  const effectiveNet = packOk(netG) ? netG : ([...PACK_SIZES_G].reverse().find(packOk) ?? 250);

  const isFish = category === "FISH";
  const price = linePricePaise(cut.pricePerKgPaise, effectiveNet) + (isFish && cleaning ? cleaningFeePaise : 0);
  const gross = grossForNetG(effectiveNet, cut.yieldPercent);
  const serves = (n: number) => Math.max(1, Math.round((n * effectiveNet) / 500));

  async function addToCart(e: React.FormEvent) {
    e.preventDefault();
    if (!loggedIn) { router.push(`/login?next=${encodeURIComponent(`/products/${slug}`)}`); return; }
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/cart", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productCutId: cut.id, netG: effectiveNet, qty: 1, cleaning: isFish && cleaning }) });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) { router.push(`/login?next=${encodeURIComponent(`/products/${slug}`)}`); return; }
      if (!res.ok) { setMsg({ text: data.error ?? "That could not be added. Please try again.", error: true }); return; }
      setMsg({ text: `Added ${formatWeight(effectiveNet)} of ${cutLabel(category, cut.cut).toLowerCase()} to your cart.`, error: false, link: true });
      start(() => router.refresh()); // keep the button busy until the header cart count has refreshed too
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={addToCart} aria-labelledby="buy-heading" className="card pad sticky" style={{ position: "sticky", top: 90 }}>
      <h2 id="buy-heading" style={{ fontSize: 24, marginBottom: 14 }}>Choose your cut and weight</h2>

      <fieldset style={{ border: 0, padding: 0, margin: "0 0 14px" }}>
        <legend className="lbl" style={{ marginBottom: 8 }}>Cut</legend>
        <div className="opts">
          {cuts.map((c) => (
            <label key={c.id} className="opt">
              <input type="radio" name="cut" value={c.id} checked={c.id === cut.id} onChange={() => setCutId(c.id)} />
              {cutLabel(category, c.cut)}
              <small>{formatRupees(c.pricePerKgPaise)}/kg{!noStore && !c.available ? " · sold out" : ""}</small>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset style={{ border: 0, padding: 0, margin: "0 0 14px" }}>
        <legend className="lbl" style={{ marginBottom: 8 }}>Net weight (what you receive)</legend>
        <div className="opts">
          {PACK_SIZES_G.map((g) => (
            <label key={g} className="opt">
              <input type="radio" name="weight" value={g} checked={g === effectiveNet} disabled={!packOk(g)} onChange={() => setNetG(g)} />
              {formatWeight(g)}{!packOk(g) ? <small>Not enough stock</small> : null}
            </label>
          ))}
        </div>
      </fieldset>

      {isFish && (
        <label className="chk" style={{ margin: "0 0 14px", cursor: "pointer" }}>
          <input className="ck2" type="checkbox" checked={cleaning} onChange={(e) => setCleaning(e.target.checked)} />
          Clean and scale
          <b>+{formatRupees(cleaningFeePaise)}</b>
        </label>
      )}

      {soldOut && (
        <p className="banner" role="status" style={{ margin: "0 0 10px" }}>Sold out for today. You can still order it for tomorrow: it is packed from tomorrow&apos;s fresh catch.</p>
      )}
      {(
        <>
          <p aria-live="polite" style={{ margin: "6px 0" }}>
            <b style={{ fontSize: 30, fontFamily: "var(--body)" }}>{formatRupees(price)}</b>{" "}
            <span className="muted">for {formatWeight(effectiveNet)} of {cutLabel(category, cut.cut).toLowerCase()}{isFish && cleaning ? ", cleaned" : ""}</span>
          </p>
          <p className="hint" style={{ marginBottom: 14 }}>
            About {serves(cut.servesMin)}–{serves(cut.servesMax)} servings
            {cut.pieces ? pieceText(Math.max(1, Math.round((cut.pieces * effectiveNet) / 500))) : ""}. We take about {formatWeight(gross)} from stock
            to give you {formatWeight(effectiveNet)} after cleaning and cutting.
          </p>
        </>
      )}
      {noStore && (
        <div className="status">
          <p style={{ marginBottom: 10 }}>Stock depends on your area. Set your location to see availability and add this to your cart.</p>
          <OpenLocationButton />
        </div>
      )}

      <button type="submit" className="btn cta wide" disabled={busy || refreshing || noStore}>{busy || refreshing ? <FishBusy label="Into the basket..." /> : soldOut ? "Add to cart for tomorrow" : "Add to cart"}</button>
      <div role="status" aria-live="polite">
        {msg && (
          <p className={`status${msg.error ? " error" : ""}`} style={{ marginTop: 10 }}>
            {msg.text} {msg.link && <Link href="/cart" className="lk">View cart</Link>}
          </p>
        )}
      </div>
      {!loggedIn && !noStore && !soldOut && <p className="hint" style={{ marginTop: 8 }}>You will be asked to log in before the item is added.</p>}
    </form>
  );
}
