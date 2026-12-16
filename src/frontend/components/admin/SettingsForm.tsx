"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import FishBusy from "@/frontend/components/ui/FishBusy";
import { SOURCE_LABEL, capacityProblem, resolveCapacity } from "@/shared/rules/capacity";
import { rupeesToPaise } from "@/shared/rules/catalogue";
import { gstinProblem } from "@/shared/rules/gst";
import type { AdminSettings } from "@/shared/types/admin";

const rs = (paise: number) => String(paise / 100);
const num = (v: string): number | null => (v.trim() === "" ? null : Number(v));

/** The three levels of slot limit, the store's money settings and each slot's cutoff, with a live "in effect" column. */
export default function SettingsForm({ settings }: { settings: AdminSettings }) {
  const router = useRouter();
  const [gCap, setGCap] = useState(String(settings.global.slotCapacity ?? 10));
  const [clean, setClean] = useState(rs(settings.global.cleaningFeePaise));
  const [gstItems, setGstItems] = useState(String(settings.global.gstItemsPercent));
  const [gstFees, setGstFees] = useState(String(settings.global.gstFeesPercent));
  const [jOn, setJOn] = useState(settings.jinn.enabled);
  const [jGuest, setJGuest] = useState(settings.jinn.guestAccess);
  const [jMin, setJMin] = useState(String(settings.jinn.perMin));
  const [jDay, setJDay] = useState(String(settings.jinn.perDay));
  const [gstin, setGstin] = useState(settings.store.gstin ?? "");
  const [sCap, setSCap] = useState(settings.store.slotCapacity === null ? "" : String(settings.store.slotCapacity));
  const [fee, setFee] = useState(rs(settings.store.deliveryFeePaise));
  const [min, setMin] = useState(rs(settings.store.minOrderPaise));
  const [radius, setRadius] = useState(String(settings.store.serviceRadiusKm));
  const [slots, setSlots] = useState(settings.slots.map((s) => ({ id: s.id, label: s.label, cutoff: String(s.cutoffMinutes), cap: s.capacity === null ? "" : String(s.capacity) })));
  const [problem, setProblem] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [sending, setSending] = useState(false);
  const [pending, start] = useTransition();
  const busy = sending || pending;

  const globalNum = Number(gCap);
  const effective = (cap: string) => resolveCapacity(num(cap), num(sCap), Number.isFinite(globalNum) ? globalNum : null);

  function check(): string | null {
    const g = capacityProblem(globalNum);
    if (g) return `Limit for all stores: ${g}`;
    if (sCap.trim() !== "") { const p = capacityProblem(Number(sCap)); if (p) return `Limit for this store: ${p}`; }
    for (const s of slots) {
      if (s.cap.trim() !== "") { const p = capacityProblem(Number(s.cap)); if (p) return `Limit for ${s.label}: ${p}`; }
      if (!/^\d+$/.test(s.cutoff) || Number(s.cutoff) > 720) return `Cutoff for ${s.label}: enter minutes from 0 to 720.`;
    }
    for (const [name, v] of [["Cleaning fee", clean], ["Delivery fee", fee], ["Minimum order", min]] as const) if (rupeesToPaise(v) === null) return `${name}: enter an amount in rupees.`;
    for (const [name, v] of [["GST on food items", gstItems], ["GST on fees", gstFees]] as const) if (!(Number(v) >= 0 && Number(v) <= 40) || v.trim() === "") return `${name}: enter a percentage from 0 to 40.`;
    for (const [name, v, max] of [["Jinn messages per minute", jMin, 100], ["Jinn messages per day", jDay, 5000]] as const) if (!/^\d+$/.test(v) || Number(v) < 1 || Number(v) > max) return `${name}: enter a whole number from 1 to ${max}.`;
    if (gstin.trim() !== "") { const gp = gstinProblem(gstin); if (gp) return `GSTIN: ${gp}`; }
    const r = Number(radius);
    if (!(r >= 1 && r <= 200)) return "Delivery radius: enter km from 1 to 200.";
    return null;
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setOk(false);
    const p = check();
    if (p) { setProblem(p); return; } // nothing is sent until everything is valid
    setProblem(null);
    setSending(true);
    start(async () => {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          global: { slotCapacity: globalNum, cleaningFeePaise: rupeesToPaise(clean), gstItemsPercent: Number(gstItems), gstFeesPercent: Number(gstFees) },
          store: { gstin: gstin.trim() === "" ? null : gstin.trim().toUpperCase(), slotCapacity: num(sCap), deliveryFeePaise: rupeesToPaise(fee), minOrderPaise: rupeesToPaise(min), serviceRadiusKm: Number(radius) },
          jinn: { enabled: jOn, guestAccess: jGuest, perMin: Number(jMin), perDay: Number(jDay) },
          slots: slots.map((s) => ({ id: s.id, capacity: num(s.cap), cutoffMinutes: Number(s.cutoff) })),
        }),
      }).catch(() => null);
      const data = await res?.json().catch(() => ({}));
      setSending(false);
      if (!res || !res.ok) { setProblem(data?.error ?? "Could not save. Please check your connection and try again."); return; }
      setOk(true);
      router.refresh();
    });
  }

  return (
    <form onSubmit={save} noValidate>
      <div role="alert">{problem && <p className="status error">{problem}</p>}</div>
      <div role="status" aria-live="polite">{ok && <p className="okbox">Saved. New limits apply to today&apos;s and later slots, never below the orders already booked.</p>}</div>

      <section className="card pad">
        <h2>All stores</h2>
        <p className="hint">These apply to every store. Changing them affects all stores that have no limit of their own.</p>
        <div className="form2" style={{ marginTop: 10, alignItems: "start" }}>
          <div className="field"><label htmlFor="g-cap">Slot limit for all stores (orders per slot)</label><input id="g-cap" inputMode="numeric" value={gCap} onChange={(e) => setGCap(e.target.value)} /></div>
          <div className="field"><label htmlFor="g-clean">Clean and scale fee per pack (₹)</label><input id="g-clean" inputMode="decimal" value={clean} onChange={(e) => setClean(e.target.value)} /></div>
          <div className="field"><label htmlFor="g-gi">GST on food items (%)</label><input id="g-gi" inputMode="decimal" value={gstItems} onChange={(e) => setGstItems(e.target.value)} aria-describedby="g-gh" /><span id="g-gh" className="hint">Prices already include GST. Fresh unpackaged meat and fish are usually 0.</span></div>
          <div className="field"><label htmlFor="g-gf">GST on delivery and cleaning fees (%)</label><input id="g-gf" inputMode="decimal" value={gstFees} onChange={(e) => setGstFees(e.target.value)} /></div>
        </div>
      </section>

      <section className="card pad" style={{ marginTop: 16 }}>
        <h2>Jinn, the chat assistant</h2>
        <p className="hint">Applies to every store. Switch Jinn off here if it misbehaves; the chat button then disappears for everyone.</p>
        <div className="form2" style={{ marginTop: 10, alignItems: "start" }}>
          <div className="field chkrow"><label><input type="checkbox" checked={jOn} onChange={(e) => setJOn(e.target.checked)} /> Jinn is switched on</label></div>
          <div className="field chkrow"><label><input type="checkbox" checked={jGuest} onChange={(e) => setJGuest(e.target.checked)} disabled={!jOn} /> Let visitors who are not logged in use Jinn</label><span className="hint">Off is safer: visitors cannot get orders or tickets, and every message costs money.</span></div>
          <div className="field"><label htmlFor="j-min">Messages allowed per person per minute</label><input id="j-min" inputMode="numeric" value={jMin} onChange={(e) => setJMin(e.target.value)} /></div>
          <div className="field"><label htmlFor="j-day">Messages allowed per person per day</label><input id="j-day" inputMode="numeric" value={jDay} onChange={(e) => setJDay(e.target.value)} /></div>
        </div>
      </section>

      <section className="card pad" style={{ marginTop: 16 }}>
        <h2>{settings.store.name}</h2>
        <div className="form2" style={{ marginTop: 10, alignItems: "start" }}>
          <div className="field"><label htmlFor="s-cap">Slot limit for this store</label><input id="s-cap" inputMode="numeric" value={sCap} onChange={(e) => setSCap(e.target.value)} placeholder="Same as all stores" aria-describedby="s-cap-h" /><span id="s-cap-h" className="hint">Leave empty to use the limit for all stores ({gCap || "10"}).</span></div>
          <div className="field"><label htmlFor="s-fee">Delivery fee (₹)</label><input id="s-fee" inputMode="decimal" value={fee} onChange={(e) => setFee(e.target.value)} /></div>
          <div className="field"><label htmlFor="s-min">Minimum order (₹)</label><input id="s-min" inputMode="decimal" value={min} onChange={(e) => setMin(e.target.value)} /></div>
          <div className="field"><label htmlFor="s-rad">Delivery radius (km)</label><input id="s-rad" inputMode="decimal" value={radius} onChange={(e) => setRadius(e.target.value)} /></div>
          <div className="field"><label htmlFor="s-gstin">GSTIN of this store</label><input id="s-gstin" value={gstin} onChange={(e) => setGstin(e.target.value)} placeholder="36ABCDE1234F1ZB" maxLength={15} autoCapitalize="characters" aria-describedby="s-gstin-h" /><span id="s-gstin-h" className="hint">Printed on invoices. Leave empty if not registered.</span></div>
        </div>
      </section>

      <section className="card" style={{ marginTop: 16, overflowX: "auto" }}>
        <h2 style={{ padding: "18px 20px 0" }}>Delivery slots</h2>
        <p className="hint" style={{ padding: "0 20px" }}>Each slot can have its own limit. Leave it empty to use the store&apos;s or the limit for all stores. The cutoff is how many minutes before a slot starts that today&apos;s orders stop.</p>
        <table className="t">
          <thead><tr><th scope="col">Slot</th><th scope="col">Own limit</th><th scope="col">Cutoff (minutes)</th><th scope="col">In effect</th></tr></thead>
          <tbody>
            {slots.map((s, i) => {
              const eff = effective(s.cap);
              return (
                <tr key={s.id}>
                  <th scope="row" style={{ textTransform: "none", letterSpacing: 0, fontSize: 15, color: "var(--ink)" }}>{s.label}</th>
                  <td><label className="visually-hidden" htmlFor={`cap-${s.id}`}>Own limit for {s.label}</label><input id={`cap-${s.id}`} inputMode="numeric" value={s.cap} placeholder="Inherit" style={{ width: 110 }} onChange={(e) => setSlots((x) => x.map((y, j) => (j === i ? { ...y, cap: e.target.value } : y)))} /></td>
                  <td><label className="visually-hidden" htmlFor={`cut-${s.id}`}>Cutoff for {s.label}</label><input id={`cut-${s.id}`} inputMode="numeric" value={s.cutoff} style={{ width: 110 }} onChange={(e) => setSlots((x) => x.map((y, j) => (j === i ? { ...y, cutoff: e.target.value } : y)))} /></td>
                  <td><b>{eff.value}</b> <span className="muted">orders, from {SOURCE_LABEL[eff.source]}</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <div className="tools" style={{ marginTop: 16 }}>
        <button type="submit" className="btn" disabled={busy}>{busy ? <FishBusy label="Saving..." /> : "Save settings"}</button>
      </div>
    </form>
  );
}
