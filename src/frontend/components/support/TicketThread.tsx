import { STORE_TIME_ZONE } from "@/shared/rules/time";
import type { TicketMessageView } from "@/shared/types/support";

const when = (d: Date) => new Intl.DateTimeFormat("en-IN", { timeZone: STORE_TIME_ZONE, day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true }).format(d);

/** The conversation of a ticket, oldest first. `viewer` decides what the customer's own messages are called. */
export default function TicketThread({ messages, viewer, customerName }: { messages: TicketMessageView[]; viewer: "customer" | "admin"; customerName?: string | null }) {
  const who = (m: TicketMessageView) => (m.author === "USER" ? (viewer === "customer" ? "You" : customerName || "Customer") : m.author === "STAFF" ? "FreshCatch support" : "Jinn, the assistant");
  return (
    <ol className="thread" aria-label="Conversation">
      {messages.map((m) => (
        <li key={`${m.id}-${m.at.getTime()}`} className={`msg ${m.author === "USER" ? "mine" : m.author === "STAFF" ? "team" : "bot"}`}>
          <div className="who"><b>{who(m)}</b><span className="muted">{when(m.at)}</span></div>
          <p>{m.body}</p>
        </li>
      ))}
    </ol>
  );
}
