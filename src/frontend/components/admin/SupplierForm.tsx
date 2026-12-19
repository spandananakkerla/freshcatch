"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { SupplierRow } from "@/shared/types/suppliers";

/** Add a supplier, or change one. A supplier is switched off, never deleted, so old receipts keep their name. */
export default function SupplierForm({ s }: { s?: SupplierRow }) {
  const router = useRouter();
  const [f, setF] = useState({ name: s?.name ?? "", phone: s?.phone ?? "", city: s?.city ?? "", gstin: s?.gstin ?? "", supplies: s?.supplies ?? "", paymentTermsDays: String(s?.paymentTermsDays ?? 0), notes: s?.notes ?? "", active: s?.active ?? true });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  const id = s ? `s${s.id}` : "new";

  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(null);
    const res = await fetch("/api/admin/suppliers", { method: s ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...(s ? { id: s.id } : {}), ...f, paymentTermsDays: Number(f.paymentTermsDays) }) }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setBusy(false);
    if (!res || !res.ok) return setMsg({ ok: false, text: data?.error ?? "That could not be saved. Please try again." });
    setMsg({ ok: true, text: s ? "Saved." : "Supplier added." });
    if (!s) setF({ name: "", phone: "", city: "", gstin: "", supplies: "", paymentTermsDays: "0", notes: "", active: true });
    router.refresh();
  }

  return (
    <form onSubmit={save} aria-label={s ? `Edit ${s.name}` : "Add a supplier"} style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", alignItems: "end" }}>
      <div className="field" style={{ margin: 0 }}><label htmlFor={`${id}-n`}>Name</label><input id={`${id}-n`} value={f.name} onChange={set("name")} maxLength={60} required /></div>
      <div className="field" style={{ margin: 0 }}><label htmlFor={`${id}-p`}>Phone</label><input id={`${id}-p`} value={f.phone} onChange={set("phone")} maxLength={20} /></div>
      <div className="field" style={{ margin: 0 }}><label htmlFor={`${id}-c`}>City</label><input id={`${id}-c`} value={f.city} onChange={set("city")} maxLength={60} /></div>
      <div className="field" style={{ margin: 0 }}><label htmlFor={`${id}-g`}>GSTIN (optional)</label><input id={`${id}-g`} value={f.gstin} onChange={set("gstin")} maxLength={15} /></div>
      <div className="field" style={{ margin: 0 }}><label htmlFor={`${id}-s`}>Supplies</label><input id={`${id}-s`} value={f.supplies} onChange={set("supplies")} maxLength={120} placeholder="Sea fish, prawns" /></div>
      <div className="field" style={{ margin: 0 }}><label htmlFor={`${id}-t`}>Payment due after (days)</label><input id={`${id}-t`} inputMode="numeric" value={f.paymentTermsDays} onChange={set("paymentTermsDays")} style={{ width: 90 }} /></div>
      <div className="field" style={{ margin: 0, gridColumn: "1 / -1" }}><label htmlFor={`${id}-o`}>Notes</label><input id={`${id}-o`} value={f.notes} onChange={set("notes")} maxLength={300} /></div>
      <label style={{ display: "flex", gap: 8, alignItems: "center" }}><input type="checkbox" checked={f.active} onChange={set("active")} /> Active (can be chosen when goods arrive)</label>
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}><button className="btn" type="submit" disabled={busy}>{busy ? "Saving..." : s ? "Save" : "Add supplier"}</button>{msg && <span role={msg.ok ? "status" : "alert"} className={msg.ok ? "" : "tag-warn"}>{msg.text}</span>}</div>
    </form>
  );
}
