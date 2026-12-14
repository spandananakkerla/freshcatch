"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { STATUS_LABEL, type OrderStatusKey } from "@/shared/order-labels";

export default function OrderActions({ orderId, next, blockedReason, canCancel }: { orderId: number; next: OrderStatusKey | null; blockedReason: string | null; canCancel: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState("");
  const [err, setErr] = useState<string | null>(null);

  async function send(status: OrderStatusKey, note?: string) {
    setBusy(true); setErr(null);
    const res = await fetch(`/api/admin/orders/${orderId}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status, note }) });
    setBusy(false);
    if (!res.ok) return setErr((await res.json().catch(() => ({}))).error ?? "Could not update the order.");
    setCancelling(false); setReason("");
    router.refresh();
  }

  if (!next && !canCancel) return <p className="muted">This order is finished.</p>;
  return (
    <div>
      <div className="tools" style={{ marginTop: 0 }}>
        {next && <button className="btn" type="button" disabled={busy || !!blockedReason} onClick={() => send(next)}>Mark as {STATUS_LABEL[next].toLowerCase()}</button>}
        {canCancel && !cancelling && <button className="btn out" type="button" disabled={busy} onClick={() => setCancelling(true)}>Cancel order</button>}
      </div>
      {blockedReason && <p className="hint">{blockedReason}</p>}
      {cancelling && (
        <form className="mini" onSubmit={(e) => { e.preventDefault(); send("CANCELLED", reason); }}>
          <div className="field"><label htmlFor="creason">Reason for cancelling</label><input id="creason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={200} style={{ width: 260 }} /></div>
          <button className="btn cta" type="submit" disabled={busy}>Confirm cancel</button>
          <button className="btn out" type="button" onClick={() => setCancelling(false)}>Keep order</button>
        </form>
      )}
      {err && <p role="alert" className="status error">{err}</p>}
    </div>
  );
}
