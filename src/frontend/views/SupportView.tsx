import Link from "next/link";
import ShowMore from "@/frontend/components/ui/ShowMore";
import { STORE_TIME_ZONE } from "@/shared/rules/time";
import type { TicketSummary } from "@/shared/types/support";

const when = (d: Date) => new Intl.DateTimeFormat("en-IN", { timeZone: STORE_TIME_ZONE, day: "numeric", month: "short", year: "numeric" }).format(d);
const STATUS: Record<TicketSummary["status"], string> = { OPEN: "Open", IN_PROGRESS: "In progress", RESOLVED: "Resolved", CLOSED: "Closed" };

export default function SupportView({ tickets, total }: { tickets: TicketSummary[]; total: number; limit: number }) {
  return (
    <div className="in page">
      <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link> › <span aria-current="page">Support tickets</span></nav>
      <div className="ttl"><h1>Support tickets</h1><p>Problems you have reported about an order or the site.</p></div>
      {tickets.length === 0 ? (
        <div className="card pad" style={{ textAlign: "center", padding: "40px 20px", marginTop: 18 }}>
          <h2 style={{ fontSize: 26 }}>No tickets</h2>
          <p className="muted" style={{ margin: "8px 0 16px" }}>If something goes wrong with an order, tell Jinn, our assistant, and a ticket will appear here. You can open it to follow the conversation with our team.</p>
          <Link href="/orders" className="btn">Go to your orders</Link>
        </div>
      ) : (
        <ul style={{ display: "grid", gap: 14, marginTop: 18 }}>
          {tickets.map((t) => (
            <li key={t.id} className="card pad ordcard">
              <div>
                <b style={{ fontSize: 18 }}><Link href={`/support/${t.id}`}>Ticket #{t.id}: {t.summary}</Link></b>
                <p className="muted" style={{ fontSize: 14 }}>{when(t.createdAt)}{t.orderId ? <> · <Link href={`/orders/${t.orderId}`} className="lk">Order #{t.orderId}</Link></> : null}</p>
              </div>
              <div className="ordright"><Link href={`/support/${t.id}`} className="lk">View ›</Link> <span className={`pill ${t.status === "RESOLVED" || t.status === "CLOSED" ? "ok" : "info"}`}><i />{STATUS[t.status]}</span></div>
            </li>
          ))}
        </ul>
      )}
      <ShowMore shown={tickets.length} total={total} noun="tickets" href={(n) => `/support?limit=${n}`} />
    </div>
  );
}
