import Link from "next/link";
import OrderActions from "@/frontend/components/admin/OrderActions";
import { formatRupees, formatWeight } from "@/shared/format";
import { PAYMENT_LABEL, STATUS_LABEL } from "@/shared/order-labels";
import { STORE_TIME_ZONE, dayWord } from "@/shared/rules/time";
import type { AdminOrderDetail } from "@/shared/types/admin";

const when = (d: Date) => new Intl.DateTimeFormat("en-IN", { timeZone: STORE_TIME_ZONE, day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true }).format(d);

export default function AdminOrderDetailView({ order }: { order: AdminOrderDetail }) {
  const word = dayWord(order.slotDay);
  const date = new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", day: "numeric", month: "short" }).format(order.slotDay);
  const pay = order.payment;
  return (
    <>
      <nav className="crumbs" aria-label="Breadcrumb"><Link href="/admin/orders">Orders</Link> › <span aria-current="page">#{order.id}</span></nav>
      <div className="ttl"><h1>Order #{order.id}</h1><p>{when(order.createdAt)} · {order.storeName}</p></div>
      <p style={{ margin: "0 0 12px" }}><Link href={`/admin/trace?q=${order.id}`} className="lk">Trace the lots this order came from ›</Link></p>
      <div className="grid2">
        <div>
          <section className="card pad" aria-labelledby="ac-h">
            <h2 id="ac-h">Status: {STATUS_LABEL[order.status]}</h2>
            {order.needsAttention && <p className="warnbox" style={{ margin: "8px 0" }}>This order needs attention: stock was short when it was scheduled.</p>}
            <div style={{ margin: "10px 0" }}><OrderActions orderId={order.id} next={order.nextStatus} blockedReason={order.nextBlockedReason} canCancel={order.canCancel} /></div>
            <h3 style={{ fontSize: 16, margin: "14px 0 6px" }}>History</h3>
            <ol className="tl" aria-label="Order history">
              {order.events.map((e, i) => <li key={i} className="done"><b>{STATUS_LABEL[e.status]}</b><span>{when(e.at)}{e.note ? ` · ${e.note}` : ""}</span></li>)}
            </ol>
          </section>
          <section className="card" style={{ overflowX: "auto" }} aria-labelledby="ai-h">
            <h2 id="ai-h" style={{ padding: "18px 20px 0" }}>Items to pack</h2>
            <table className="t">
              <thead><tr><th scope="col">Item</th><th scope="col">Packs</th><th scope="col" className="num">Price</th></tr></thead>
              <tbody>
                {order.items.map((g, i) => (
                  <tr key={i}>
                    <th scope="row" style={{ textTransform: "none", letterSpacing: 0, fontSize: 15, color: "var(--ink)" }}>{g.name}<br /><span className="muted" style={{ fontWeight: 400 }}>{g.cutName} · {formatWeight(g.netG)} each{g.cleaningPaise > 0 ? " · clean and scale" : ""}</span></th>
                    <td>{g.packs}</td><td className="num">{formatRupees(g.linePaise + g.cleaningPaise)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
        <aside>
          <section className="card pad">
            <h2>Customer</h2>
            <p><b>{order.customer.name}</b></p>
            <p className="muted">{order.customer.email}{order.customer.phone ? ` · ${order.customer.phone}` : ""}</p>
            <p style={{ marginTop: 8 }}>{[order.address.line1, order.address.area, order.address.city, order.address.pincode].filter(Boolean).join(", ")}</p>
            {order.address.phone && <p style={{ marginTop: 4 }}><b>Delivery phone:</b> {order.address.phone.slice(0, 5)} {order.address.phone.slice(5)}</p>}
          </section>
          <section className="card pad">
            <h2>Delivery</h2>
            <p><b>{word ? `${word}, ` : ""}{date}, {order.slotLabel}</b></p>
            {order.stockPending && <p className="hint">Scheduled order: stock is taken when that day&apos;s stock is entered.</p>}
          </section>
          <section className="card pad">
            <h2>Money</h2>
            <dl className="sumlist">
              <div><dt>Items</dt><dd>{formatRupees(order.itemsPaise)}</dd></div>
              {order.cleaningPaise > 0 && <div><dt>Clean and scale</dt><dd>{formatRupees(order.cleaningPaise)}</dd></div>}
              <div><dt>Delivery</dt><dd>{formatRupees(order.deliveryFeePaise)}</dd></div>
              <div className="tot"><dt>Total</dt><dd>{formatRupees(order.totalPaise)}</dd></div>
            </dl>
            {pay && <p className="hint" style={{ marginTop: 8 }}>{PAYMENT_LABEL[pay.method] ?? pay.method}{pay.last4 ? ` ending ${pay.last4}` : ""} · {pay.status.toLowerCase()}</p>}
          </section>
        </aside>
      </div>
    </>
  );
}
