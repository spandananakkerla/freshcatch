import Link from "next/link";
import CommentForm from "@/frontend/components/support/CommentForm";
import TicketThread from "@/frontend/components/support/TicketThread";
import { STORE_TIME_ZONE } from "@/shared/rules/time";
import { TICKET_PRIORITY_LABEL, TICKET_STATUS_LABEL, type TicketDetail } from "@/shared/types/support";

const when = (d: Date) => new Intl.DateTimeFormat("en-IN", { timeZone: STORE_TIME_ZONE, day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true }).format(d);

/** One of the customer's tickets with its whole conversation and a box to add a comment. */
export default function TicketDetailView({ ticket }: { ticket: TicketDetail }) {
  const done = ticket.status === "RESOLVED" || ticket.status === "CLOSED";
  return (
    <div className="in page">
      <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link> › <Link href="/support">Support tickets</Link> › <span aria-current="page">Ticket #{ticket.id}</span></nav>
      <div className="ttl"><h1>Ticket #{ticket.id}</h1><p>{ticket.summary}</p></div>
      <section className="card pad" aria-labelledby="tk-h" style={{ marginTop: 18 }}>
        <h2 id="tk-h" className="visually-hidden">About this ticket</h2>
        <p style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <span className={`pill ${done ? "ok" : "info"}`}><i />{TICKET_STATUS_LABEL[ticket.status]}</span>
          <span className="muted">Priority: {TICKET_PRIORITY_LABEL[ticket.priority]}</span>
          <span className="muted">Opened {when(ticket.createdAt)}</span>
          {ticket.orderId ? <Link href={`/orders/${ticket.orderId}`} className="lk">Order #{ticket.orderId}</Link> : null}
        </p>
        <TicketThread messages={ticket.messages} viewer="customer" />
        <CommentForm ticketId={ticket.id} disabledReason={ticket.status === "CLOSED" ? "This ticket is closed. If you still need help, tell Jinn or open a new ticket." : undefined} />
        {ticket.status === "RESOLVED" && <p className="hint">This ticket is marked resolved. Adding a comment reopens it.</p>}
      </section>
    </div>
  );
}
