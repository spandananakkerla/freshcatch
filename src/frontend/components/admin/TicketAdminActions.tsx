"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { TICKET_STATUS_LABEL, type TicketStatusKey } from "@/shared/types/support";

/** Staff change a ticket's status. */
export default function TicketAdminActions({ ticketId, status }: { ticketId: number; status: TicketStatusKey }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function change(next: TicketStatusKey) {
    if (busy || next === status) return;
    setBusy(true); setErr(null);
    const res = await fetch(`/api/admin/support/${ticketId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: next }) }).catch(() => null);
    setBusy(false);
    if (!res || !res.ok) { setErr((await res?.json().catch(() => ({})))?.error ?? "Could not change the status."); return; }
    router.refresh();
  }

  return (
    <div>
      <div className="tools" role="group" aria-label="Ticket status" style={{ marginTop: 0 }}>
        {(Object.keys(TICKET_STATUS_LABEL) as TicketStatusKey[]).map((s) => (
          <button key={s} type="button" className={`chip${s === status ? " on" : ""}`} aria-pressed={s === status} disabled={busy} onClick={() => change(s)}>{TICKET_STATUS_LABEL[s]}</button>
        ))}
      </div>
      {err && <p role="alert" className="status error">{err}</p>}
    </div>
  );
}
