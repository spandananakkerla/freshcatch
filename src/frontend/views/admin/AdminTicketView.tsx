import Link from "next/link";
import CommentForm from "@/frontend/components/support/CommentForm";
import TicketThread from "@/frontend/components/support/TicketThread";
import TicketAdminActions from "@/frontend/components/admin/TicketAdminActions";
import { STORE_TIME_ZONE } from "@/shared/rules/time";
import { TICKET_PRIORITY_LABEL, TICKET_SOURCE_LABEL, TICKET_STATUS_LABEL, type TicketDetail } from "@/shared/types/support";

const when = (d: Date) => new Intl.DateTimeFormat("en-IN", { timeZone: STORE_TIME_ZONE, day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true }).format(d);

export default function AdminTicketView({ ticket }: { ticket: TicketDetail }) {
  return (
    <>
      <nav className="crumbs" aria-label="Breadcrumb"><Link href="/admin/support">Support tickets</Link> › <span aria-current="page">#{ticket.id}</span></nav>
      <div className="ttl"><h1>Ticket #{ticket.id}</h1><p>{ticket.summary}</p></div>
      <div className="grid2">
        <section className="card pad" aria-labelledby="conv-h">
          <h2 id="conv-h">Conversation</h2>
          <TicketThread messages={ticket.messages} viewer="admin" customerName={ticket.customerName} />
          <CommentForm ticketId={ticket.id} staff />
        </section>
        <section className="card pad" aria-labelledby="det-h">
          <h2 id="det-h">Details</h2>
          <dl className="sumlist" style={{ marginTop: 8 }}>
            <div><dt>Status</dt><dd><span className={`pill ${ticket.status === "RESOLVED" || ticket.status === "CLOSED" ? "ok" : "info"}`}><i />{TICKET_STATUS_LABEL[ticket.status]}</span></dd></div>
            <div><dt>Priority</dt><dd>{TICKET_PRIORITY_LABEL[ticket.priority]}</dd></div>
            <div><dt>Raised by</dt><dd>{TICKET_SOURCE_LABEL[ticket.source]}</dd></div>
            <div><dt>Category</dt><dd>{ticket.category.replace(/_/g, " ").toLowerCase()}</dd></div>
            <div><dt>Customer</dt><dd>{ticket.customerName ?? "Guest"}{ticket.customerEmail ? <><br /><span className="muted">{ticket.customerEmail}</span></> : null}</dd></div>
            <div><dt>Order</dt><dd>{ticket.orderId ? <Link href={`/admin/orders/${ticket.orderId}`} className="lk">#{ticket.orderId}</Link> : "None"}</dd></div>
            <div><dt>Opened</dt><dd>{when(ticket.createdAt)}</dd></div>
          </dl>
          <h3 style={{ fontSize: 16, margin: "16px 0 8px" }}>Change status</h3>
          <TicketAdminActions ticketId={ticket.id} status={ticket.status} />
          <p className="hint" style={{ marginTop: 10 }}>A reply moves an open ticket to In progress. The customer sees every reply on their ticket page.</p>
        </section>
      </div>
    </>
  );
}
