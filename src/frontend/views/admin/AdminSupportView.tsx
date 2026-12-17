import Link from "next/link";
import ShowMore from "@/frontend/components/ui/ShowMore";
import { STORE_TIME_ZONE } from "@/shared/rules/time";
import { TICKET_PRIORITY_LABEL, TICKET_SOURCE_LABEL, TICKET_STATUS_LABEL, type AdminTicketRow, type TicketPriorityKey, type TicketSourceKey, type TicketStatusKey } from "@/shared/types/support";

const when = (d: Date) => new Intl.DateTimeFormat("en-IN", { timeZone: STORE_TIME_ZONE, day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true }).format(d);

type Filters = { status: TicketStatusKey | null; source: TicketSourceKey | null; priority: TicketPriorityKey | null };

export default function AdminSupportView({ tickets, total, filters }: { tickets: AdminTicketRow[]; total: number; filters: Filters }) {
  const q = (patch: Partial<Filters>, limit?: number) => {
    const f = { ...filters, ...patch };
    const p = new URLSearchParams();
    if (f.status) p.set("status", f.status);
    if (f.source) p.set("source", f.source);
    if (f.priority) p.set("priority", f.priority);
    if (limit) p.set("limit", String(limit));
    const s = p.toString();
    return `/admin/support${s ? `?${s}` : ""}`;
  };
  return (
    <>
      <div className="ttl"><h1>Support tickets</h1><p>Every ticket, newest first. Open one to read the conversation, reply and change its status.</p></div>
      <div className="tools" role="group" aria-label="Status">
        <Link href={q({ status: null })} className={`chip${!filters.status ? " on" : ""}`}>Any status</Link>
        {(Object.keys(TICKET_STATUS_LABEL) as TicketStatusKey[]).map((s) => <Link key={s} href={q({ status: s })} className={`chip${filters.status === s ? " on" : ""}`}>{TICKET_STATUS_LABEL[s]}</Link>)}
      </div>
      <div className="tools" role="group" aria-label="Raised by">
        <Link href={q({ source: null })} className={`chip${!filters.source ? " on" : ""}`}>Anyone</Link>
        {(["AGENT", "AGENT_FALLBACK", "USER"] as TicketSourceKey[]).map((s) => <Link key={s} href={q({ source: s })} className={`chip${filters.source === s ? " on" : ""}`}>{TICKET_SOURCE_LABEL[s]}</Link>)}
      </div>
      <div className="tools" role="group" aria-label="Priority">
        <Link href={q({ priority: null })} className={`chip${!filters.priority ? " on" : ""}`}>Any priority</Link>
        {(["HIGH", "NORMAL", "LOW"] as TicketPriorityKey[]).map((p) => <Link key={p} href={q({ priority: p })} className={`chip${filters.priority === p ? " on" : ""}`}>{TICKET_PRIORITY_LABEL[p]}</Link>)}
      </div>
      {tickets.length === 0 ? <p className="card pad muted">No tickets match.</p> : (
        <div className="card" style={{ overflowX: "auto" }}>
          <table className="t">
            <caption className="visually-hidden">Support tickets</caption>
            <thead><tr><th scope="col">Ticket</th><th scope="col">Customer</th><th scope="col">Raised by</th><th scope="col">Priority</th><th scope="col">Messages</th><th scope="col">Last activity</th><th scope="col">Status</th></tr></thead>
            <tbody>
              {tickets.map((t) => (
                <tr key={t.id}>
                  <th scope="row" style={{ textTransform: "none", letterSpacing: 0, fontSize: 15 }}><Link href={`/admin/support/${t.id}`} className="lk">#{t.id}</Link><br /><span className="muted" style={{ fontWeight: 400 }}>{t.summary.slice(0, 60)}</span></th>
                  <td>{t.customerName ?? "Guest"}</td>
                  <td>{TICKET_SOURCE_LABEL[t.source]}</td>
                  <td>{t.priority === "HIGH" ? <span className="tag-warn">High</span> : TICKET_PRIORITY_LABEL[t.priority]}</td>
                  <td>{t.messageCount}</td>
                  <td>{when(t.lastActivity)}</td>
                  <td><span className={`pill ${t.status === "RESOLVED" || t.status === "CLOSED" ? "ok" : "info"}`}><i />{TICKET_STATUS_LABEL[t.status]}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <ShowMore shown={tickets.length} total={total} noun="tickets" step={25} href={(n) => q({}, n)} />
    </>
  );
}
