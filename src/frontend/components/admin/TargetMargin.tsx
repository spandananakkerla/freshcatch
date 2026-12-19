"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function TargetMargin({ target, canSet }: { target: number; canSet: boolean }) {
  const router = useRouter();
  const [v, setV] = useState(String(target));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  if (!canSet) return <p className="muted">Target margin: <b>{target}%</b> (changed in Slots and settings by an owner).</p>;
  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(null);
    const res = await fetch("/api/admin/pricing-target", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pct: Number(v) }) }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setBusy(false);
    if (!res || !res.ok) return setMsg({ ok: false, text: data?.error ?? "That could not be saved." });
    setMsg({ ok: true, text: "Saved." }); router.refresh();
  }
  return (
    <form onSubmit={save} style={{ display: "flex", gap: 10, alignItems: "end", flexWrap: "wrap" }}>
      <div className="field" style={{ margin: 0 }}><label htmlFor="tm">Target margin (%)</label><input id="tm" inputMode="numeric" value={v} onChange={(e) => setV(e.target.value)} style={{ width: 90 }} /></div>
      <button className="btn" type="submit" disabled={busy}>{busy ? "Saving..." : "Save"}</button>{msg && <span role={msg.ok ? "status" : "alert"} className={msg.ok ? "" : "tag-warn"}>{msg.text}</span>}
    </form>
  );
}
