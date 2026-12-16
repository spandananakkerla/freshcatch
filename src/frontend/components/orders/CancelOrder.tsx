"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import FishBusy from "@/frontend/components/ui/FishBusy";
import { CANCEL_REASONS, cancelReasonProblem } from "@/shared/rules/cancel";

/** Cancel button for the customer, shown only while cancelling is still allowed. A reason is required (D-093). */
export default function CancelOrder({ orderId, refundText }: { orderId: number; refundText: string | null }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [detail, setDetail] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [pending, startTransition] = useTransition();
  const busy = sending || pending;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const problem = cancelReasonProblem(reason, detail);
    if (problem) { setErr(problem); return; } // nothing is sent until a reason is chosen
    setErr(null);
    setSending(true);
    startTransition(async () => {
      const res = await fetch(`/api/orders/${orderId}/cancel`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reason, detail }) }).catch(() => null);
      if (!res || !res.ok) setErr((await res?.json().catch(() => ({})))?.error ?? "We could not cancel the order. Please check your connection and try again.");
      setSending(false);
      router.refresh();
    });
  }

  if (!open) {
    return <p style={{ marginTop: 14 }}><button type="button" className="btn out" onClick={() => setOpen(true)}>Cancel order</button></p>;
  }
  return (
    <form onSubmit={submit} className="card pad" style={{ marginTop: 14, display: "grid", gap: 10 }} aria-label="Cancel this order" noValidate>
      <p><b>Cancel order #{orderId}?</b> {refundText}</p>
      <div className="field">
        <label htmlFor="creason">Why are you cancelling?</label>
        <select id="creason" value={reason} onChange={(e) => { setReason(e.target.value); setErr(null); }} aria-invalid={err ? true : undefined} aria-describedby={err ? "cerr" : undefined}>
          <option value="">Choose a reason</option>
          {CANCEL_REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
      </div>
      {reason === "Other" && (
        <div className="field">
          <label htmlFor="cdetail">Tell us in a few words</label>
          <input id="cdetail" value={detail} maxLength={120} onChange={(e) => { setDetail(e.target.value); setErr(null); }} />
        </div>
      )}
      <div role="alert">{err && <p id="cerr" className="status error" style={{ margin: 0 }}>{err}</p>}</div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button type="submit" className="btn" disabled={busy}>{busy ? <FishBusy label="Cancelling..." /> : "Yes, cancel this order"}</button>
        <button type="button" className="btn out" disabled={busy} onClick={() => { setOpen(false); setErr(null); }}>Keep my order</button>
      </div>
    </form>
  );
}
