"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatWeight } from "@/shared/format";
import type { AdminBatchRow } from "@/shared/types/admin";

async function call(method: "POST" | "PATCH", body: unknown): Promise<string | null> {
  const res = await fetch("/api/admin/stock", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (res.ok) return null;
  return (await res.json().catch(() => ({}))).error ?? "Could not save. Please try again.";
}

const kgToG = (v: string) => Math.round(Number(v.replace(",", ".")) * 1000);

/** Add today's stock for one product, in kg. */
export function ReceiveForm({ productId, name, usualLandingTime, lastOrigin, lastCostPerKgPaise = null }: { productId: number; name: string; usualLandingTime: string; lastOrigin: string | null; lastCostPerKgPaise?: number | null; showCost?: boolean }) {
  const router = useRouter();
  const [kg, setKg] = useState("");
  const [origin, setOrigin] = useState(lastOrigin ?? ""); // starts from the latest lot's origin; change it for a lot from somewhere else
  const [time, setTime] = useState(usualLandingTime);
  const [cost, setCost] = useState(lastCostPerKgPaise !== null ? String(lastCostPerKgPaise / 100) : ""); // starts from the last real invoice cost; change it if this lot cost something else
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const grams = kgToG(kg);
    if (!Number.isFinite(grams) || grams < 100) return setMsg({ ok: false, text: "Enter the weight in kg, for example 12.5." });
    const costRupees = cost.trim() === "" ? null : Number(cost.replace(",", "."));
    if (costRupees !== null && (!Number.isFinite(costRupees) || costRupees < 0)) return setMsg({ ok: false, text: "Enter the cost per kg in rupees, for example 185." });
    setBusy(true);
    const err = await call("POST", { productId, grams, origin: origin || undefined, landedTime: time || undefined, ...(costRupees !== null ? { costPerKgPaise: Math.round(costRupees * 100) } : {}) });
    setBusy(false);
    if (err) return setMsg({ ok: false, text: err });
    setMsg({ ok: true, text: `Added ${formatWeight(grams)}.` });
    setKg(""); setOrigin(lastOrigin ?? "");
    router.refresh();
  }
  return (
    <form onSubmit={submit} className="mini" aria-label={`Add stock for ${name}`}>
      <div className="field"><label htmlFor={`kg-${productId}`}>Add kg</label><input id={`kg-${productId}`} inputMode="decimal" value={kg} onChange={(e) => setKg(e.target.value)} placeholder="12.5" /></div>
      <div className="field"><label htmlFor={`cs-${productId}`}>Cost per kg, Rs (as received)</label><input id={`cs-${productId}`} inputMode="decimal" value={cost} onChange={(e) => setCost(e.target.value)} placeholder="185" style={{ width: 110 }} title="What the supplier charged for one kg of this lot, before trimming. Used for margins and the cost of waste." /></div>
      <div className="field"><label htmlFor={`or-${productId}`}>Origin (optional)</label><input id={`or-${productId}`} value={origin} onChange={(e) => setOrigin(e.target.value)} maxLength={80} style={{ width: 150 }} /></div>
      <div className="field"><label htmlFor={`lt-${productId}`}>Landed at (IST)</label><input id={`lt-${productId}`} type="time" value={time} onChange={(e) => setTime(e.target.value)} aria-describedby={`lth-${productId}`} title="Starts from this product's usual landing time. Change it if this lot landed at another time." style={{ width: 130 }} /><span id={`lth-${productId}`} className="visually-hidden">Starts from this product's usual landing time. Change it if this lot landed at another time.</span></div>
      <button className="btn" type="submit" disabled={busy}>{busy ? "Adding..." : "Add stock"}</button>
      {msg && <span role="status" className={msg.ok ? "" : "tag-warn"}>{msg.text}</span>}
    </form>
  );
}

/** Remove spoiled stock or correct the count of one batch. */
export function BatchActions({ batch, name }: { batch: AdminBatchRow; name: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<"WASTE" | "CORRECT" | null>(null);
  const [kg, setKg] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const g = kgToG(kg);
    if (!Number.isFinite(g) || g < (mode === "WASTE" ? 1 : 0)) return setErr("Enter a weight in kg.");
    setBusy(true);
    const err = await call("PATCH", mode === "WASTE" ? { mode, batchId: batch.id, grams: g, reason } : { mode, batchId: batch.id, newOnHandG: g, reason });
    setBusy(false);
    if (err) return setErr(err);
    setMode(null); setKg(""); setReason(""); setErr(null);
    router.refresh();
  }
  if (!mode) {
    return (
      <span style={{ display: "inline-flex", gap: 8 }}>
        <button type="button" className="linkbtn" onClick={() => setMode("WASTE")} aria-label={`Remove spoiled stock from ${name} batch ${batch.id}`}>Remove spoiled stock</button>
        <button type="button" className="linkbtn" onClick={() => setMode("CORRECT")} aria-label={`Correct count of ${name} batch ${batch.id}`}>Correct count</button>
      </span>
    );
  }
  return (
    <form onSubmit={submit} className="mini" aria-label={mode === "WASTE" ? "Remove spoiled stock" : "Correct stock count"}>
      <div className="field"><label htmlFor={`a-${batch.id}`}>{mode === "WASTE" ? "Remove (kg)" : "Count now (kg)"}</label><input id={`a-${batch.id}`} inputMode="decimal" value={kg} onChange={(e) => setKg(e.target.value)} /></div>
      <div className="field"><label htmlFor={`r-${batch.id}`}>Reason</label><input id={`r-${batch.id}`} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={120} style={{ width: 170 }} /></div>
      <button className="btn" type="submit" disabled={busy}>Save</button>
      <button className="btn out" type="button" onClick={() => { setMode(null); setErr(null); }}>Cancel</button>
      {err && <span role="alert" className="tag-warn">{err}</span>}
    </form>
  );
}
