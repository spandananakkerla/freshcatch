"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const todayIst = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

/** Record a supplier's invoice, optionally against one of the store's purchase orders. */
export function InvoiceAdd({ suppliers, pos }: { suppliers: Array<{ id: number; name: string; paymentTermsDays: number }>; pos: Array<{ id: number; supplierId: number; status: string }> }) {
  const router = useRouter();
  const [f, setF] = useState({ supplierId: "", number: "", date: todayIst(), total: "", gst: "", poId: "", note: "" });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const terms = suppliers.find((s) => String(s.id) === f.supplierId)?.paymentTermsDays;
  const myPos = pos.filter((p) => String(p.supplierId) === f.supplierId);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setMsg(null);
    const amountPaise = Math.round(Number(f.total.replace(",", ".")) * 100), gstPaise = f.gst.trim() === "" ? 0 : Math.round(Number(f.gst.replace(",", ".")) * 100);
    if (!f.supplierId || !Number.isFinite(amountPaise) || !Number.isFinite(gstPaise)) return setMsg({ ok: false, text: "Choose the supplier and enter the total in rupees." });
    setBusy(true);
    const res = await fetch("/api/admin/supplier-invoices", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ supplierId: Number(f.supplierId), number: f.number, invoiceDate: f.date, amountPaise, gstPaise, purchaseOrderId: f.poId ? Number(f.poId) : null, note: f.note || undefined }) }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setBusy(false);
    if (!res || !res.ok) return setMsg({ ok: false, text: data?.error ?? "That could not be saved. Please try again." });
    setMsg({ ok: true, text: "Invoice recorded." }); setF({ ...f, number: "", total: "", gst: "", poId: "", note: "" });
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="card pad" aria-labelledby="inv-new" style={{ display: "grid", gap: 12, marginBottom: 18 }}>
      <h2 id="inv-new" style={{ fontSize: 18 }}>Record a supplier invoice</h2>
      <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", alignItems: "end" }}>
        <div className="field" style={{ margin: 0 }}><label htmlFor="iv-s">Supplier</label><select id="iv-s" value={f.supplierId} onChange={set("supplierId")} required><option value="">Choose...</option>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
        <div className="field" style={{ margin: 0 }}><label htmlFor="iv-n">Invoice number</label><input id="iv-n" value={f.number} onChange={set("number")} maxLength={40} required /></div>
        <div className="field" style={{ margin: 0 }}><label htmlFor="iv-d">Invoice date</label><input id="iv-d" type="date" value={f.date} onChange={set("date")} required /></div>
        <div className="field" style={{ margin: 0 }}><label htmlFor="iv-t">Total, Rs (GST included)</label><input id="iv-t" inputMode="decimal" value={f.total} onChange={set("total")} required /></div>
        <div className="field" style={{ margin: 0 }}><label htmlFor="iv-g">GST in it, Rs (optional)</label><input id="iv-g" inputMode="decimal" value={f.gst} onChange={set("gst")} /></div>
        <div className="field" style={{ margin: 0 }}><label htmlFor="iv-p">Purchase order (optional)</label><select id="iv-p" value={f.poId} onChange={set("poId")} disabled={!f.supplierId}><option value="">None</option>{myPos.map((p) => <option key={p.id} value={p.id}>Order #{p.id}</option>)}</select></div>
      </div>
      {terms !== undefined && <p className="hint" style={{ margin: 0 }}>This supplier is paid {terms} days after the invoice date.</p>}
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}><button className="btn" type="submit" disabled={busy}>{busy ? "Saving..." : "Record invoice"}</button>{msg && <span role={msg.ok ? "status" : "alert"} className={msg.ok ? "" : "tag-warn"}>{msg.text}</span>}</div>
    </form>
  );
}

/** Mark an invoice paid, with the date and a reference (a record only: no money moves). */
export function InvoicePay({ id }: { id: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(todayIst());
  const [ref, setRef] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  async function go(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(null);
    const res = await fetch("/api/admin/supplier-invoices", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, paidOn: date, ref }) }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setBusy(false);
    if (!res || !res.ok) return setErr(data?.error ?? "That could not be saved.");
    router.refresh();
  }
  if (!open) return <button type="button" className="btn out sm2" onClick={() => setOpen(true)}>Mark paid</button>;
  return (
    <form onSubmit={go} style={{ display: "inline-flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
      <label className="visually-hidden" htmlFor={`pd-${id}`}>Payment date</label><input id={`pd-${id}`} type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
      <label className="visually-hidden" htmlFor={`pr-${id}`}>Payment reference</label><input id={`pr-${id}`} value={ref} onChange={(e) => setRef(e.target.value)} placeholder="Reference" maxLength={60} style={{ width: 130 }} />
      <button className="btn sm2" type="submit" disabled={busy}>{busy ? "Saving..." : "Save"}</button><button type="button" className="btn out sm2" onClick={() => setOpen(false)}>Cancel</button>
      {err && <span role="alert" className="tag-warn">{err}</span>}
    </form>
  );
}
