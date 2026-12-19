"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatRupees, formatWeight } from "@/shared/format";
import type { ReorderRow } from "@/shared/types/procurement";

/** The suggestions, with a box to tick the ones to order and a button that makes one purchase order from them. */
export default function ReorderTable({ rows, suppliers }: { rows: ReorderRow[]; suppliers: Array<{ id: number; name: string }> }) {
  const router = useRouter();
  const [pick, setPick] = useState<Record<number, boolean>>(Object.fromEntries(rows.filter((r) => r.suggestedG > 0).map((r) => [r.productId, true])));
  const [kg, setKg] = useState<Record<number, string>>(Object.fromEntries(rows.map((r) => [r.productId, String(r.suggestedG / 1000)])));
  const [price, setPrice] = useState<Record<number, string>>(Object.fromEntries(rows.map((r) => [r.productId, r.lastCostPerKgPaise !== null ? String(r.lastCostPerKgPaise / 100) : ""])));
  const [supplierId, setSupplierId] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const chosen = rows.filter((r) => pick[r.productId]);

  async function make() {
    setMsg(null);
    if (!supplierId) return setMsg({ ok: false, text: "Choose the supplier to order from." });
    const lines = chosen.map((r) => ({ productId: r.productId, orderedG: Math.round(Number((kg[r.productId] ?? "0").replace(",", ".")) * 1000), agreedCostPerKgPaise: Math.round(Number((price[r.productId] ?? "").replace(",", ".")) * 100) }));
    if (lines.length === 0) return setMsg({ ok: false, text: "Tick at least one product." });
    if (lines.some((l) => !Number.isFinite(l.orderedG) || !Number.isFinite(l.agreedCostPerKgPaise) || l.agreedCostPerKgPaise <= 0)) return setMsg({ ok: false, text: "Every ticked product needs a weight and a price per kg." });
    setBusy(true);
    const res = await fetch("/api/admin/purchase-orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ supplierId: Number(supplierId), note: "Made from the reorder suggestions", lines }) }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setBusy(false);
    if (!res || !res.ok) return setMsg({ ok: false, text: data?.error ?? "That could not be saved. Please try again." });
    setMsg({ ok: true, text: `Purchase order #${data.id} created. Find it on the Purchase orders page.` });
    router.refresh();
  }

  return (
    <>
      <div style={{ overflowX: "auto" }}>
        <table className="t"><caption className="visually-hidden">Reorder suggestions</caption>
          <thead><tr><th scope="col">Order</th><th scope="col">Product</th><th scope="col">Sold a day</th><th scope="col">Booked for tomorrow</th><th scope="col">Waste</th><th scope="col">Already ordered</th><th scope="col">Suggested</th><th scope="col">Kg to order</th><th scope="col">Price per kg, Rs</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.productId}>
              <td><input type="checkbox" checked={!!pick[r.productId]} onChange={(e) => setPick({ ...pick, [r.productId]: e.target.checked })} aria-label={`Order ${r.name}`} /></td>
              <th scope="row">{r.name}</th><td>{formatWeight(r.avgDailyG)}</td><td>{r.bookedTomorrowG ? formatWeight(r.bookedTomorrowG) : "–"}</td><td>{Math.round(r.wastePct * 100)}%</td><td>{r.openPoG ? formatWeight(r.openPoG) : "–"}</td>
              <td>{r.suggestedG ? <b>{formatWeight(r.suggestedG)}</b> : <span className="muted">none needed</span>}</td>
              <td><label className="visually-hidden" htmlFor={`rk-${r.productId}`}>Kg to order for {r.name}</label><input id={`rk-${r.productId}`} inputMode="decimal" value={kg[r.productId] ?? ""} onChange={(e) => setKg({ ...kg, [r.productId]: e.target.value })} style={{ width: 80 }} /></td>
              <td><label className="visually-hidden" htmlFor={`rp-${r.productId}`}>Price per kg for {r.name}</label><input id={`rp-${r.productId}`} inputMode="decimal" value={price[r.productId] ?? ""} onChange={(e) => setPrice({ ...price, [r.productId]: e.target.value })} style={{ width: 90 }} placeholder={r.lastCostPerKgPaise !== null ? String(r.lastCostPerKgPaise / 100) : "price"} />{r.estimatedCost && r.lastCostPerKgPaise !== null ? <span className="muted" title="A demo estimate, not an invoice"> (est.)</span> : null}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      <div className="card pad" style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "end", marginTop: 14 }}>
        <div className="field" style={{ margin: 0, minWidth: 240 }}><label htmlFor="ro-s">Order from</label><select id="ro-s" value={supplierId} onChange={(e) => setSupplierId(e.target.value)}><option value="">Choose a supplier...</option>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
        <button type="button" className="btn" disabled={busy} onClick={make}>{busy ? "Creating..." : `Make a purchase order (${chosen.length} ${chosen.length === 1 ? "product" : "products"})`}</button>
        {chosen.length > 0 && <span className="muted">about {formatRupees(chosen.reduce((s, r) => { const k = Number((kg[r.productId] ?? "0").replace(",", ".")), p = Number((price[r.productId] ?? "0").replace(",", ".")); return s + (Number.isFinite(k) && Number.isFinite(p) ? Math.round(k * p * 100) : 0); }, 0))} in all</span>}
        {msg && <span role={msg.ok ? "status" : "alert"} className={msg.ok ? "" : "tag-warn"}>{msg.text}</span>}
      </div>
    </>
  );
}
