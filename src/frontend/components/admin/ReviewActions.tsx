"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** Hide a review (a reason is required) or show it again. */
export default function ReviewActions({ id, hidden }: { id: number; hidden: boolean }) {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function send(nextHidden: boolean) {
    setBusy(true); setErr(null);
    const res = await fetch("/api/admin/reviews", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, hidden: nextHidden, reason }) }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setBusy(false);
    if (!res || !res.ok) return setErr(data?.error ?? "That could not be saved. Please try again.");
    setAsking(false); setReason("");
    router.refresh();
  }

  if (hidden) return <><button type="button" className="btn out sm2" disabled={busy} onClick={() => send(false)}>{busy ? "Working..." : "Show again"}</button>{err && <span role="alert" className="tag-warn"> {err}</span>}</>;
  if (!asking) return <button type="button" className="btn out sm2" onClick={() => setAsking(true)}>Hide</button>;
  return (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
      <label className="visually-hidden" htmlFor={`why-${id}`}>Reason for hiding</label>
      <input id={`why-${id}`} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (required)" maxLength={120} disabled={busy} style={{ minWidth: 220 }} />
      <button type="button" className="btn sm2" disabled={busy || reason.trim().length < 3} onClick={() => send(true)}>{busy ? "Hiding..." : "Hide review"}</button>
      <button type="button" className="btn out sm2" disabled={busy} onClick={() => { setAsking(false); setErr(null); }}>Cancel</button>
      {err && <span role="alert" className="tag-warn">{err}</span>}
    </div>
  );
}
