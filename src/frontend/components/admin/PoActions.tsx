"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** Cancel an order nothing has arrived for, or close one that will not be filled in full. */
export default function PoActions({ id, status, started }: { id: number; status: string; started: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [ask, setAsk] = useState(false);
  if (status === "CANCELLED" || status === "RECEIVED") return null;
  const action = started ? "close" : "cancel";
  async function go() {
    setBusy(true); setErr(null);
    const res = await fetch("/api/admin/purchase-orders", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, action }) }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setBusy(false); setAsk(false);
    if (!res || !res.ok) return setErr(data?.error ?? "That could not be saved.");
    router.refresh();
  }
  return (
    <span style={{ display: "inline-flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
      {!ask && <button type="button" className="btn out sm2" onClick={() => setAsk(true)}>{started ? "Close (accept what arrived)" : "Cancel order"}</button>}
      {ask && <><span>{started ? "Close this order as it is?" : "Cancel this order?"}</span><button type="button" className="btn sm2" disabled={busy} onClick={go}>Yes</button><button type="button" className="btn out sm2" onClick={() => setAsk(false)}>No</button></>}
      {err && <span role="alert" className="tag-warn">{err}</span>}
    </span>
  );
}
