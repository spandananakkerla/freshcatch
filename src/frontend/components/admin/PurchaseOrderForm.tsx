"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

interface Line { productId: string; kg: string; price: string }

/** A new purchase order: a supplier, an expected day, and the products with the kg and the agreed price per kg. */
export default function PurchaseOrderForm({ suppliers, products }: { suppliers: Array<{ id: number; name: string }>; products: Array<{ id: number; name: string }> }) {
  const router = useRouter();
  const [supplierId, setSupplierId] = useState("");
  const [expectedOn, setExpectedOn] = useState("");
  const [note, setNote] = useState("");
  const [lines, setLines] = useState<Line[]>([{ productId: "", kg: "", price: "" }]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const setLine = (i: number, k: keyof Line, v: string) => setLines(lines.map((l, j) => (j === i ? { ...l, [k]: v } : l)));
  const num = (v: string) => Number(v.replace(",", "."));

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setMsg(null);
    if (!supplierId) return setMsg({ ok: false, text: "Choose a supplier." });
    const payload = lines.map((l) => ({ productId: Number(l.productId), orderedG: Math.round(num(l.kg) * 1000), agreedCostPerKgPaise: Math.round(num(l.price) * 100) }));
    if (payload.some((l) => !l.productId || !Number.isFinite(l.orderedG) || !Number.isFinite(l.agreedCostPerKgPaise))) return setMsg({ ok: false, text: "Fill in the product, the kg and the price on every line." });
    setBusy(true);
    const res = await fetch("/api/admin/purchase-orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ supplierId: Number(supplierId), ...(expectedOn ? { expectedOn } : {}), ...(note.trim() ? { note: note.trim() } : {}), lines: payload }) }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setBusy(false);
    if (!res || !res.ok) return setMsg({ ok: false, text: data?.error ?? "That could not be saved. Please try again." });
    setMsg({ ok: true, text: `Purchase order #${data.id} created.` }); setLines([{ productId: "", kg: "", price: "" }]); setNote(""); setExpectedOn("");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="card pad" aria-labelledby="po-new" style={{ display: "grid", gap: 12, marginBottom: 18 }}>
      <h2 id="po-new" style={{ fontSize: 18 }}>New purchase order</h2>
      <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", alignItems: "end" }}>
        <div className="field" style={{ margin: 0 }}><label htmlFor="po-s">Supplier</label><select id="po-s" value={supplierId} onChange={(e) => setSupplierId(e.target.value)} required><option value="">Choose...</option>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
        <div className="field" style={{ margin: 0 }}><label htmlFor="po-d">Expected on (optional)</label><input id="po-d" type="date" value={expectedOn} onChange={(e) => setExpectedOn(e.target.value)} /></div>
        <div className="field" style={{ margin: 0 }}><label htmlFor="po-n">Note (optional)</label><input id="po-n" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} /></div>
      </div>
      <fieldset style={{ border: 0, padding: 0, margin: 0, display: "grid", gap: 8 }}>
        <legend style={{ fontWeight: 700 }}>Products</legend>
        {lines.map((l, i) => (
          <div key={i} style={{ display: "grid", gap: 8, gridTemplateColumns: "minmax(180px, 2fr) 120px 140px auto", alignItems: "end" }}>
            <div className="field" style={{ margin: 0 }}><label htmlFor={`po-p${i}`}>Product</label><select id={`po-p${i}`} value={l.productId} onChange={(e) => setLine(i, "productId", e.target.value)}><option value="">Choose...</option>{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
            <div className="field" style={{ margin: 0 }}><label htmlFor={`po-k${i}`}>Kg (as received)</label><input id={`po-k${i}`} inputMode="decimal" value={l.kg} onChange={(e) => setLine(i, "kg", e.target.value)} placeholder="20" /></div>
            <div className="field" style={{ margin: 0 }}><label htmlFor={`po-r${i}`}>Agreed price per kg, Rs</label><input id={`po-r${i}`} inputMode="decimal" value={l.price} onChange={(e) => setLine(i, "price", e.target.value)} placeholder="185" /></div>
            {lines.length > 1 ? <button type="button" className="btn out sm2" onClick={() => setLines(lines.filter((_, j) => j !== i))}>Remove</button> : <span />}
          </div>
        ))}
        {lines.length < 30 && <button type="button" className="btn out sm2" style={{ justifySelf: "start" }} onClick={() => setLines([...lines, { productId: "", kg: "", price: "" }])}>Add another product</button>}
      </fieldset>
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}><button className="btn" type="submit" disabled={busy}>{busy ? "Saving..." : "Create purchase order"}</button>{msg && <span role={msg.ok ? "status" : "alert"} className={msg.ok ? "" : "tag-warn"}>{msg.text}</span>}</div>
    </form>
  );
}
