import ShowMore from "@/frontend/components/ui/ShowMore";
import type { OutboxRow } from "@/shared/types/outbox";

const when = (d: Date) => new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true }).format(d);
const KIND: Record<string, string> = { password_reset: "Password reset", password_changed: "Password changed" };

export default function AdminOutboxView({ rows, total, limit, secrets }: { rows: OutboxRow[]; total: number; limit: number; secrets: boolean }) {
  return (
    <>
      <div className="ttl"><h1>Emails</h1><p>The emails the shop would send. No email service is connected, so they are recorded here and not delivered to an inbox.{secrets ? " Your role can open one-time links: anyone who has a link can take over that account, so pass it on only to the account's owner." : " One-time links are hidden for your role."}</p></div>
      {rows.length === 0 ? <p className="card" style={{ padding: 18 }}>No email has been recorded yet.</p> : (
        <div className="stack">
          {rows.map((r) => (
            <details key={r.id} className="card" style={{ padding: "12px 16px" }}>
              <summary style={{ cursor: "pointer" }}><b>{r.subject}</b><span className="muted"> · to {r.toEmail} · {KIND[r.kind] ?? r.kind} · {when(r.createdAt)}</span></summary>
              <pre style={{ whiteSpace: "pre-wrap", font: "inherit", margin: "10px 0 0" }}>{r.body}</pre>
              {r.hasLink && (r.link ? <p style={{ marginTop: 10, wordBreak: "break-all" }}><b>One-time link:</b> <code>{r.link}</code></p> : <p className="muted" style={{ marginTop: 10 }}>The one-time link is hidden for your role.</p>)}
            </details>
          ))}
        </div>
      )}
      <ShowMore shown={limit} total={total} href={(n) => `/admin/outbox?limit=${n}`} noun="emails" step={25} />
    </>
  );
}
