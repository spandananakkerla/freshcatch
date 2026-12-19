"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatRupees, formatWeight } from "@/shared/format";
import { creditForPack, toleranceBand } from "@/shared/rules/weights";
import type { PackingOrder } from "@/shared/types/packing";

const UNDER = 2, OVER = 5; // the allowed band: 2% under, 5% over (D-009)

/** One order on the packing board: start packing, weigh every item, mark packed. */
export default function PackingCard({ o }: { o: PackingOrder }) {
  const router = useRouter();
  const [w, setW] = useState<Record<number, string>>(Object.fromEntries(o.items.map((i) => [i.id, i.packedNetG ? String(i.packedNetG) : ""])));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function send(body: Record<string, unknown>) {
    setBusy(true); setErr(null);
    const res = await fetch("/api/admin/packing", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId: o.id, ...body }) }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setBusy(false);
    if (!res || !res.ok) return setErr(data?.error ?? "That could not be saved. Please try again.");
    router.refresh();
  }

  const num = (id: number) => (w[id] && /^\d+$/.test(w[id]) ? Number(w[id]) : null);
  const allWeighed = o.items.every((i) => num(i.id) !== null);
  const credit = o.items.reduce((s, i) => { const p = num(i.id); return s + (p === null ? 0 : creditForPack(i.pricePerKgPaise, i.orderedNetG, p, UNDER)); }, 0);

  return (
    <article className="card pad" aria-label={`Order ${o.id}`} style={{ marginBottom: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
        <p><b><Link href={`/admin/orders/${o.id}`}>Order #{o.id}</Link></b> <span className="muted">· {o.customer} · {o.items.length} {o.items.length === 1 ? "item" : "items"}</span>{o.needsAttention ? <span className="tag-warn"> needs attention</span> : null}</p>
        <span className="chip on" style={{ pointerEvents: "none" }}>{o.status === "CONFIRMED" ? "Waiting to pack" : o.status === "PACKING" ? "Packing" : "Packed"}</span>
      </div>
      {o.status === "CONFIRMED" && <div style={{ marginTop: 10 }}><button type="button" className="btn" disabled={busy} onClick={() => send({ action: "start" })}>{busy ? "Starting..." : "Start packing"}</button></div>}
      {o.status !== "CONFIRMED" && (
        <div style={{ overflowX: "auto", marginTop: 8 }}>
          <table className="t">
            <caption className="visually-hidden">Items of order {o.id}</caption>
            <thead><tr><th scope="col">Item</th><th scope="col">Ordered</th><th scope="col">Allowed</th><th scope="col">Packed (g)</th><th scope="col">Credit</th></tr></thead>
            <tbody>
              {o.items.map((i) => {
                const band = toleranceBand(i.orderedNetG, UNDER, OVER), p = num(i.id), c = p === null ? 0 : creditForPack(i.pricePerKgPaise, i.orderedNetG, p, UNDER);
                return (
                  <tr key={i.id}>
                    <th scope="row">{i.productName} <span className="muted">{i.cutName}</span></th>
                    <td>{formatWeight(i.orderedNetG)}</td>
                    <td className="muted">{band.minG} to {band.maxG} g</td>
                    <td>{o.status === "PACKED" ? (i.packedNetG ?? "–") : (
                      <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
                        <label className="visually-hidden" htmlFor={`w-${i.id}`}>Packed weight in grams for {i.productName}</label>
                        <input id={`w-${i.id}`} inputMode="numeric" value={w[i.id]} onChange={(e) => setW({ ...w, [i.id]: e.target.value.replace(/\D/g, "") })} style={{ width: 90 }} disabled={busy} />
                        <button type="button" className="linkbtn" onClick={() => setW({ ...w, [i.id]: String(i.orderedNetG) })}>use {i.orderedNetG}</button>
                      </span>
                    )}</td>
                    <td>{o.status === "PACKED" ? (i.creditPaise ? formatRupees(i.creditPaise) : "–") : p === null ? "" : c ? <span className="tag-warn">{formatRupees(c)}</span> : "none"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {o.status === "PACKING" && (
        <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", marginTop: 10 }}>
          <button type="button" className="btn" disabled={busy || !allWeighed} onClick={() => send({ action: "pack", weights: o.items.map((i) => ({ itemId: i.id, packedNetG: num(i.id) })) })}>{busy ? "Saving..." : "Mark packed"}</button>
          {allWeighed ? <span className="muted">{credit ? `Short-weight credit ${formatRupees(credit)} will be recorded.` : "No credit: every item is within the allowed band."}</span> : <span className="muted">Weigh every item to mark it packed.</span>}
        </div>
      )}
      {err && <p role="alert" className="tag-warn" style={{ marginTop: 8 }}>{err}</p>}
    </article>
  );
}
