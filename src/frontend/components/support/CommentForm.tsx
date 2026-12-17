"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** The box under a conversation. The customer adds a comment; staff send a reply (`staff`). */
export default function CommentForm({ ticketId, staff = false, disabledReason }: { ticketId: number; staff?: boolean; disabledReason?: string }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  if (disabledReason) return <p className="hint" style={{ marginTop: 14 }}>{disabledReason}</p>;

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (text.trim().length < 2) { setErr(staff ? "Please write a reply." : "Please write a few words."); return; }
    setBusy(true); setErr(null);
    const res = await fetch(staff ? `/api/admin/support/${ticketId}` : `/api/support/${ticketId}/messages`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ body: text }) }).catch(() => null);
    setBusy(false);
    if (!res || !res.ok) { setErr((await res?.json().catch(() => ({})))?.error ?? "Could not send. Please check your connection and try again."); return; }
    setText("");
    router.refresh();
  }

  const id = `cf-${ticketId}-${staff ? "s" : "c"}`;
  return (
    <form onSubmit={send} noValidate style={{ marginTop: 16 }}>
      <div className="field">
        <label htmlFor={id}>{staff ? "Reply to the customer" : "Add a comment"}</label>
        <textarea id={id} value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={1000} style={{ width: "100%" }} />
      </div>
      {err && <p role="alert" className="status error">{err}</p>}
      <button className="btn cta" type="submit" disabled={busy}>{busy ? "Sending..." : staff ? "Send reply" : "Send comment"}</button>
    </form>
  );
}
