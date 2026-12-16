import Link from "next/link";
import AutoRefresh from "@/frontend/components/orders/AutoRefresh";
import CancelOrder from "@/frontend/components/orders/CancelOrder";
import { customerCanCancel } from "@/shared/rules/cancel";
import { formatRupees, formatWeight } from "@/shared/format";
import { PAYMENT_LABEL, PROVIDER_LABEL, STATUS_HINT, STATUS_LABEL, STATUS_STEPS } from "@/shared/order-labels";
import { formatPhone } from "@/shared/rules/phone";
import { STORE_TIME_ZONE, dayWord } from "@/shared/rules/time";
import type { OrderDetail } from "@/shared/types/orders";

const when = (d: Date) => new Intl.DateTimeFormat("en-IN", { timeZone: STORE_TIME_ZONE, day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true }).format(d);

export default function OrderDetailView({ order, justPlaced }: { order: OrderDetail; justPlaced: boolean }) {
  const status = order.status;
  const reached = new Map(order.events.map((e) => [e.status, e]));
  const curIdx = STATUS_STEPS.indexOf(status);
  const pay = order.payment;
  const word = dayWord(order.slotDate);
  const active = status !== "DELIVERED" && status !== "CANCELLED";
  const slotDate = new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", day: "numeric", month: "short" }).format(order.slotDate);

  return (
    <div className="in page">
      {active && !order.scheduled && <AutoRefresh />}
      <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link> › <Link href="/orders">Orders</Link> › <span aria-current="page">#{order.id}</span></nav>
      {justPlaced && (
        <div className="okbox" role="status" style={{ marginBottom: 16 }}>
          Thank you. Your order #{order.id} is placed. It will be delivered {word ? word.toLowerCase() : `on ${slotDate}`} between {order.slotLabel}.
          {order.scheduled && " It is packed from that day's fresh catch, and its progress starts then."}
        </div>
      )}
      <div className="ttl"><h1>Order #{order.id}</h1><p>{when(order.createdAt)} · {order.storeName}</p></div>

      <div className="grid2" style={{ marginTop: 18 }}>
        <div style={{ display: "grid", gap: 20 }}>
          <section className="card pad" aria-labelledby="st-h">
            <h2 id="st-h" style={{ fontSize: 22, marginBottom: 4 }}>Status: {STATUS_LABEL[status]}</h2>
            <p className="muted" style={{ marginBottom: 14 }}>{order.scheduled ? `Scheduled for ${word ? word.toLowerCase() : slotDate}. We start on it that morning.` : STATUS_HINT[status]}</p>
            {order.needsAttention && <p className="warnbox" style={{ marginBottom: 12 }}>Stock was short for this order. The store will contact you.</p>}
            {status === "CANCELLED" ? (
              <p className="warnbox">{(() => {
                const note = reached.get("CANCELLED")?.note ?? "";
                if (note.startsWith("Cancelled by you: ")) return `You cancelled this order. Reason: ${note.slice("Cancelled by you: ".length)}.`;
                return `This order was cancelled${note ? `: ${note}` : "."}`;
              })()}</p>
            ) : (
              <ol className="tl" aria-label="Order progress">
                {STATUS_STEPS.map((s, idx) => {
                  const e = reached.get(s);
                  return (
                    <li key={s} className={idx < curIdx ? "done" : idx === curIdx ? "done cur" : ""} aria-current={idx === curIdx ? "step" : undefined}>
                      <b>{STATUS_LABEL[s]}</b>
                      <span>{e ? `${when(e.at)}${e.note ? ` · ${e.note}` : ""}` : "Not yet"}</span>
                    </li>
                  );
                })}
              </ol>
            )}
            {customerCanCancel(status) && (
              <CancelOrder orderId={order.id} refundText={pay && pay.method !== "COD" && pay.status === "SUCCESS" ? `Your payment of ${formatRupees(order.totalPaise)} will be refunded.` : null} />
            )}
            {active && !customerCanCancel(status) && <p className="hint" style={{ marginTop: 12 }}>Your order is being prepared, so it can no longer be cancelled.</p>}
          </section>

          <section className="card" style={{ overflowX: "auto" }} aria-labelledby="it-h">
            <h2 id="it-h" style={{ fontSize: 22, padding: "18px 20px 0" }}>Items</h2>
            <table className="t">
              <thead><tr><th scope="col">Item</th><th scope="col">Packs</th><th scope="col">Price</th></tr></thead>
              <tbody>
                {order.items.map((g, i) => (
                  <tr key={i}>
                    <th scope="row" style={{ textTransform: "none", letterSpacing: 0, fontSize: 15, color: "var(--ink)" }}>
                      {g.name}<br /><span className="muted" style={{ fontWeight: 400 }}>{g.cutName} · {formatWeight(g.netG)} each{g.cleaningPaise > 0 ? " · cleaned and scaled" : ""}</span>
                    </th>
                    <td>{g.packs}</td>
                    <td>{formatRupees(g.linePaise + g.cleaningPaise)}{g.cleaningPaise > 0 && <><br /><span className="muted" style={{ fontSize: 13 }}>incl. cleaning {formatRupees(g.cleaningPaise)}</span></>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>

        <aside style={{ display: "grid", gap: 20, alignContent: "start" }}>
          <section className="card pad" aria-labelledby="sm-h">
            <h2 id="sm-h" style={{ fontSize: 22, marginBottom: 12 }}>Summary</h2>
            <dl className="sumlist">
              <div><dt>Items</dt><dd>{formatRupees(order.itemsPaise)}</dd></div>
              {order.cleaningPaise > 0 && <div><dt>Clean and scale</dt><dd>{formatRupees(order.cleaningPaise)}</dd></div>}
              <div><dt>Delivery</dt><dd>{formatRupees(order.deliveryFeePaise)}</dd></div>
              <div className="tot"><dt>Total</dt><dd>{formatRupees(order.totalPaise)}</dd></div>
            </dl>
            {order.gst.totals.gstPaise > 0 && <p className="hint" style={{ marginTop: 6 }}>Total includes GST of {formatRupees(order.gst.totals.gstPaise)}.</p>}
            {status !== "CANCELLED" && <p style={{ marginTop: 10 }}><Link href={`/orders/${order.id}/invoice`} className="btn out">View invoice</Link></p>}
            {pay && (
              <p className="hint" style={{ marginTop: 10 }}>
                Payment: {PAYMENT_LABEL[pay.method] ?? pay.method}{pay.provider && pay.method !== "CARD" && pay.method !== "COD" ? ` (${PROVIDER_LABEL[pay.provider] ?? pay.provider})` : ""}{pay.last4 ? ` ending ${pay.last4}` : ""}
                {` · ${pay.status === "SUCCESS" ? "paid" : pay.status === "PENDING" && pay.method === "COD" ? "pay on delivery" : pay.status === "COLLECTED" ? "cash collected" : pay.status === "REFUNDED" ? "refunded" : pay.status.toLowerCase()}`}
              </p>
            )}
          </section>
          <section className="card pad" aria-labelledby="dl-h">
            <h2 id="dl-h" style={{ fontSize: 22, marginBottom: 8 }}>Delivery</h2>
            <p><b>{word ? `${word}, ` : ""}{slotDate}, {order.slotLabel}</b></p>
            <p className="muted" style={{ marginTop: 6 }}>{order.address.label}: {[order.address.line1, order.address.area, order.address.city, order.address.pincode].filter(Boolean).join(", ")}</p>
            {order.address.phone && <p className="muted" style={{ marginTop: 4 }}>Phone: {formatPhone(order.address.phone)}</p>}
          </section>
        </aside>
      </div>
    </div>
  );
}
