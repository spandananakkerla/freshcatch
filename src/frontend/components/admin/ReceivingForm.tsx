"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CHILLED_MAX_C, QUALITY_LABEL, REJECT_ABOVE_C, receivingProblem, suggestQuality, type Quality } from "@/shared/rules/receiving";
import type { ReceivingOptions } from "@/shared/types/suppliers";

const toG = (v: string) => Math.round(Number(v.replace(",", ".")) * 1000);

/** A delivery arrives: weigh it, take its temperature, accept or reject, and what is accepted becomes a stock lot. */
export default function ReceivingForm({ options }: { options: ReceivingOptions }) {
  const router = useRouter();
  const [f, setF] = useState({ poLine: "", supplierId: "", productId: "", kg: "", rejectedKg: "0", temp: "", cost: "", origin: "", time: "", reason: "", note: "" });
  const [quality, setQuality] = useState<Quality>("OK");
  const [touchedQuality, setTouchedQuality] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const tempC = f.temp.trim() === "" ? null : Number(f.temp.replace(",", "."));
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const next = { ...f, [k]: e.target.value }; setF(next);
    if (k === "temp" && !touchedQuality) { const t = next.temp.trim() === "" ? null : Number(next.temp.replace(",", ".")); const q = suggestQuality(Number.isFinite(t as number) ? t : null); setQuality(q); if (q === "REJECTED") setF({ ...next, rejectedKg: next.kg || "0" }); }
  };
  const line = f.poLine ? options.openLines.find((l) => String(l.lineId) === f.poLine) : undefined;
  const weighedG = toG(f.kg || "0");
  const rejectedG = quality === "REJECTED" ? weighedG : toG(f.rejectedKg || "0");
  const problem = f.productId && f.kg ? receivingProblem({ weighedG, rejectedG, tempC: tempC !== null && Number.isFinite(tempC) ? tempC : null, quality, rejectReason: f.reason, note: f.note }) : null;
  const acceptedG = Math.max(0, weighedG - rejectedG);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setMsg(null);
    if (!f.productId) return setMsg({ ok: false, text: "Choose the product." });
    if (problem) return setMsg({ ok: false, text: problem });
    const cost = f.cost.trim() === "" ? null : Number(f.cost.replace(",", "."));
    if (cost !== null && (!Number.isFinite(cost) || cost < 0)) return setMsg({ ok: false, text: "Enter the cost per kg in rupees, for example 185." });
    setBusy(true);
    const res = await fetch("/api/admin/receiving", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...(line ? { purchaseOrderLineId: line.lineId } : {}), supplierId: line ? line.supplierId : f.supplierId ? Number(f.supplierId) : null, productId: Number(f.productId), weighedG, rejectedG, tempC, quality, rejectReason: f.reason, note: f.note, ...(cost !== null ? { costPerKgPaise: Math.round(cost * 100) } : {}), ...(f.origin.trim() ? { origin: f.origin.trim() } : {}), ...(f.time ? { landedTime: f.time } : {}) }) }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setBusy(false);
    if (!res || !res.ok) return setMsg({ ok: false, text: data?.error ?? "That could not be saved. Please try again." });
    setMsg({ ok: true, text: data.acceptedG > 0 ? `Recorded. ${data.acceptedG / 1000} kg is now in stock.` : "Recorded. Nothing was added to stock: the whole delivery was rejected." });
    setF({ ...f, poLine: "", kg: "", rejectedKg: "0", temp: "", reason: "", note: "" }); setQuality("OK"); setTouchedQuality(false);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="card pad" aria-label="Record a delivery" style={{ display: "grid", gap: 12 }}>
      {options.openLines.length > 0 && (
        <div className="field" style={{ margin: 0, maxWidth: 560 }}><label htmlFor="rc-po">Against a purchase order (optional)</label>
          <select id="rc-po" value={f.poLine} onChange={(e) => { const l = options.openLines.find((x) => String(x.lineId) === e.target.value); setF({ ...f, poLine: e.target.value, supplierId: l ? String(l.supplierId) : f.supplierId, productId: l ? String(l.productId) : f.productId, kg: l && !f.kg ? String(l.remainingG / 1000) : f.kg }); }}>
            <option value="">No purchase order</option>{options.openLines.map((l) => <option key={l.lineId} value={l.lineId}>Order #{l.poId} · {l.supplier} · {l.product} · {(l.remainingG / 1000).toFixed(1)} kg still due</option>)}
          </select><span className="hint">The order's agreed price is used as the cost unless you type one below.</span></div>
      )}
      <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", alignItems: "end" }}>
        <div className="field" style={{ margin: 0 }}><label htmlFor="rc-s">Supplier</label><select id="rc-s" value={f.supplierId} onChange={set("supplierId")} disabled={!!line}><option value="">No supplier (own catch or market)</option>{options.suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
        <div className="field" style={{ margin: 0 }}><label htmlFor="rc-p">Product</label><select id="rc-p" value={f.productId} onChange={set("productId")} required disabled={!!line}><option value="">Choose...</option>{options.products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
        <div className="field" style={{ margin: 0 }}><label htmlFor="rc-k">Weight that arrived (kg)</label><input id="rc-k" inputMode="decimal" value={f.kg} onChange={set("kg")} placeholder="20" required /></div>
        <div className="field" style={{ margin: 0 }}><label htmlFor="rc-t">Temperature on arrival (°C)</label><input id="rc-t" inputMode="decimal" value={f.temp} onChange={set("temp")} placeholder="2.5" required aria-describedby="rc-th" /></div>
      </div>
      <p id="rc-th" className="hint" style={{ margin: 0 }}>Fresh stock is kept at 0 to {CHILLED_MAX_C} °C. Warmer needs a note; above {REJECT_ABOVE_C} °C the whole delivery must be rejected.</p>
      <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", alignItems: "end" }}>
        <div className="field" style={{ margin: 0 }}><label htmlFor="rc-q">Quality check</label><select id="rc-q" value={quality} onChange={(e) => { setTouchedQuality(true); const q = e.target.value as Quality; setQuality(q); if (q === "REJECTED") setF({ ...f, rejectedKg: f.kg || "0" }); }}>{(Object.keys(QUALITY_LABEL) as Quality[]).map((q) => <option key={q} value={q}>{QUALITY_LABEL[q]}</option>)}</select></div>
        <div className="field" style={{ margin: 0 }}><label htmlFor="rc-r">Rejected (kg)</label><input id="rc-r" inputMode="decimal" value={quality === "REJECTED" ? f.kg : f.rejectedKg} onChange={set("rejectedKg")} disabled={quality === "REJECTED"} /></div>
        <div className="field" style={{ margin: 0 }}><label htmlFor="rc-rr">Reason for rejecting</label><input id="rc-rr" value={f.reason} onChange={set("reason")} maxLength={200} placeholder="Smell, damaged, warm" /></div>
        <div className="field" style={{ margin: 0 }}><label htmlFor="rc-n">Note</label><input id="rc-n" value={f.note} onChange={set("note")} maxLength={300} /></div>
      </div>
      <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", alignItems: "end" }}>
        <div className="field" style={{ margin: 0 }}><label htmlFor="rc-c">Cost per kg, Rs (as received)</label><input id="rc-c" inputMode="decimal" value={f.cost} onChange={set("cost")} placeholder="185" /></div>
        <div className="field" style={{ margin: 0 }}><label htmlFor="rc-o">Origin (optional)</label><input id="rc-o" value={f.origin} onChange={set("origin")} maxLength={80} /></div>
        <div className="field" style={{ margin: 0 }}><label htmlFor="rc-l">Landed at (IST, optional)</label><input id="rc-l" type="time" value={f.time} onChange={set("time")} /></div>
      </div>
      {f.kg && <p aria-live="polite" style={{ margin: 0 }}><b>{(acceptedG / 1000).toFixed(1)} kg</b> will go into stock{rejectedG > 0 ? <>, <b>{(rejectedG / 1000).toFixed(1)} kg</b> rejected</> : null}.</p>}
      {problem && f.kg && f.productId && <p role="status" className="tag-warn" style={{ margin: 0 }}>{problem}</p>}
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}><button className="btn" type="submit" disabled={busy}>{busy ? "Recording..." : "Record delivery"}</button>{msg && <span role={msg.ok ? "status" : "alert"} className={msg.ok ? "" : "tag-warn"}>{msg.text}</span>}</div>
    </form>
  );
}
