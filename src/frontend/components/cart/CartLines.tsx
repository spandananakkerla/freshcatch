"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import type { CartLine } from "@/shared/types/cart";
import { MAX_QTY_PER_LINE } from "@/shared/rules/limits";
import { formatRupees, formatWeight } from "@/shared/format";
import FishBusy from "@/frontend/components/ui/FishBusy";
import { ProductThumb } from "@/frontend/components/ui/ProductImage";

const ISSUE_TEXT: Record<NonNullable<CartLine["issue"]>, string> = {
  UNAVAILABLE: "No longer available. Remove it to continue.",
  SOLD_OUT: "Sold out at your store today. You can still order it for tomorrow.",
  NOT_ENOUGH: "Not enough in stock today for this quantity. Order it for tomorrow, or reduce it to order for today.",
};

export default function CartLines({ lines, cleaningFeePaise }: { lines: CartLine[]; cleaningFeePaise: number }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  // `pending` stays true until the refreshed cart arrives, so the row keeps showing progress the whole time.
  const [pending, startTransition] = useTransition();
  // What the person just asked for is shown at once; the server's answer replaces it when it arrives.
  const [shown, setShown] = useState<Record<number, { qty?: number; cleaning?: boolean }>>({});
  useEffect(() => { if (!pending) setShown({}); }, [pending, lines]);
  const [busyWord, setBusyWord] = useState<Record<number, string>>({}); // what is happening to each row, in fish-counter words
  const isBusy = (id: number) => pending && busyId === id;

  function call(method: "PATCH" | "DELETE", body: object, id: number, word: string, change?: { qty?: number; cleaning?: boolean }) {
    setBusyId(id);
    setBusyWord((w) => ({ ...w, [id]: word }));
    setError(null);
    if (change) setShown((s) => ({ ...s, [id]: change }));
    startTransition(async () => {
      const res = await fetch("/api/cart", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
      if (!res || !res.ok) setError((await res?.json().catch(() => ({})))?.error ?? "That change could not be saved. Please try again.");
      router.refresh();
    });
  }

  return (
    <div>
      <div role="alert" aria-live="assertive">{error && <p className="status error">{error}</p>}</div>
      <ul className="card" style={{ overflow: "hidden" }}>
        {lines.map((l) => (
          <li key={l.id} className="cartrow" aria-busy={isBusy(l.id)} style={isBusy(l.id) ? { opacity: 0.65 } : undefined}>
            <span className="ib"><ProductThumb slug={l.slug} category={l.category} name={l.name} images={l.images} /></span>
            <div className="cr-main">
              <b><Link href={`/products/${l.slug}`}>{l.name}</Link></b>
              <span className="muted">{l.cutName} · {formatWeight(l.netG)} · {formatRupees(l.pricePerKgPaise)}/kg</span>
              {l.category === "FISH" && (
                <label className="cr-clean">
                  <input className="ck2" type="checkbox" checked={shown[l.id]?.cleaning ?? l.cleaning} disabled={isBusy(l.id)} onChange={(e) => call("PATCH", { itemId: l.id, cleaning: e.target.checked }, l.id, e.target.checked ? "Scaling..." : "Updating...", { cleaning: e.target.checked })} />
                  Clean and scale <b>+{formatRupees(cleaningFeePaise)} per pack</b>
                </label>
              )}
              {l.issue && <p className={l.issue === "UNAVAILABLE" ? "status error" : "hint"} role="status" style={{ margin: "6px 0 0" }}>{ISSUE_TEXT[l.issue]}</p>}
            </div>
            <div className="cr-qty" role="group" aria-label={`Quantity for ${l.name}`}>
              <button type="button" className="qbtn" aria-label={`Decrease packs of ${l.name}`} disabled={isBusy(l.id) || l.qty <= 1} onClick={() => call("PATCH", { itemId: l.id, qty: l.qty - 1 }, l.id, "Weighing...", { qty: l.qty - 1 })}>−</button>
              <span aria-live="polite" aria-label={`${shown[l.id]?.qty ?? l.qty} packs`}>{shown[l.id]?.qty ?? l.qty}</span>
              <button type="button" className="qbtn" aria-label={`Increase packs of ${l.name}`} disabled={isBusy(l.id) || l.qty >= MAX_QTY_PER_LINE} onClick={() => call("PATCH", { itemId: l.id, qty: l.qty + 1 }, l.id, "Weighing...", { qty: l.qty + 1 })}>+</button>
            </div>
            <div className="cr-price">
              <b>{isBusy(l.id) ? <FishBusy label={busyWord[l.id] ?? "Updating..."} /> : formatRupees(l.weightPaise + l.cleaningPaise)}</b>
              {l.cleaning && <small className="muted">incl. cleaning {formatRupees(l.cleaningPaise)}</small>}
              <button type="button" className="linkbtn" disabled={isBusy(l.id)} onClick={() => call("DELETE", { itemId: l.id }, l.id, "Back on the ice...")}>Remove<span className="visually-hidden"> {l.name}</span></button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
