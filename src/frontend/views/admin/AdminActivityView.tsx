import Link from "next/link";
import ShowMore from "@/frontend/components/ui/ShowMore";
import type { AdminAuditRow } from "@/shared/types/admin";

const when = (iso: string) => new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(iso));

export default function AdminActivityView({ rows, total, limit }: { rows: AdminAuditRow[]; total: number; limit: number }) {
  return (
    <>
      <div className="ttl"><h1>Activity log</h1><p>Every change made in the admin portal, newest first: who did it, what it was, and the values before and after. Nothing here can be edited.</p></div>
      {rows.length === 0 ? <p className="card" style={{ padding: 18 }}>No changes have been recorded yet.</p> : (
        <div className="stack">
          {rows.map((r) => (
            <details key={r.id} className="card" style={{ padding: "12px 16px" }}>
              <summary style={{ cursor: "pointer" }}>
                <b>{r.label}</b>
                <span className="muted"> · {r.what} · {r.actor} · {when(r.at)}</span>
              </summary>
              <div style={{ marginTop: 10, display: "grid", gap: 8 }}>
                {r.changes.length === 0 ? <p className="muted">No values were recorded for this change.</p> : (
                  <div style={{ overflowX: "auto" }}>
                    <table className="t">
                      <caption className="visually-hidden">What changed in {r.what}</caption>
                      <thead><tr><th scope="col">Field</th><th scope="col">Before</th><th scope="col">After</th></tr></thead>
                      <tbody>
                        {r.changes.map((c) => (
                          <tr key={c.field}><th scope="row">{c.field}</th><td>{c.from ?? <span className="muted">not set</span>}</td><td><b>{c.to ?? <span className="muted">cleared</span>}</b></td></tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {r.link && <p><Link href={r.link} className="lk">Open {r.what} ›</Link></p>}
              </div>
            </details>
          ))}
        </div>
      )}
      <ShowMore shown={limit} total={total} href={(n) => `/admin/activity?limit=${n}`} noun="changes" />
    </>
  );
}
