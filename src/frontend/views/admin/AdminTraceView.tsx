import Link from "next/link";
import { formatWeight } from "@/shared/format";
import { STATUS_LABEL, type OrderStatusKey } from "@/shared/order-labels";
import type { LotTrace, OrderTrace, TraceLot } from "@/shared/types/traceability";

const when = (d: Date | null) => (d ? new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true }).format(d) : "–");
const day = (d: Date) => new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short" }).format(d);
const status = (s: string) => STATUS_LABEL[s as OrderStatusKey] ?? s;
const Lot = ({ l }: { l: TraceLot }) => <li><b>{l.lotCode ?? `batch ${l.batchId}`}</b> · {l.origin ?? "origin not recorded"} · supplier {l.supplier ?? "not recorded"} · landed {when(l.landedAt)} · <b>{formatWeight(l.grams)}</b> taken from it</li>;

export default function AdminTraceView({ q, order, lots, searched, isOrder }: { q: string; order: OrderTrace | null; lots: LotTrace[]; searched: boolean; isOrder: boolean }) {
  return (
    <>
      <div className="ttl"><h1>Traceability</h1><p>Where an order's meat and fish came from, and who received a lot. Type an order number to see its lots, or part of a lot code (for example <code>pomfret</code> or <code>2026-12-19</code>) to see every order that took stock from it. Useful if a lot has to be recalled.</p></div>
      <form method="get" className="card pad" style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "end", marginBottom: 16 }}>
        <div className="field" style={{ margin: 0, minWidth: 260 }}><label htmlFor="trace-q">Order number or lot code</label><input id="trace-q" name="q" defaultValue={q} maxLength={60} autoComplete="off" /></div>
        <button className="btn" type="submit">Trace</button>
      </form>
      {!searched && <p className="muted">Nothing searched yet.</p>}
      {searched && isOrder && !order && <p className="card" style={{ padding: 18 }} role="status">No order with that number in your stores.</p>}
      {order && (
        <section className="card pad" aria-labelledby="ot-h">
          <h2 id="ot-h" style={{ fontSize: 18 }}><Link href={`/admin/orders/${order.orderId}`}>Order #{order.orderId}</Link> <span className="muted" style={{ fontWeight: 400 }}>· {order.customer} · {order.store.replace("FreshCatch - ", "")} · {day(order.slotDay)} · {status(order.status)}</span></h2>
          {order.items.map((i) => (
            <div key={i.itemId} style={{ marginTop: 12 }}>
              <p><b>{i.productName}</b>, {i.cutName} <span className="muted">· ordered {formatWeight(i.orderedNetG)}{i.packedNetG ? ` · packed ${formatWeight(i.packedNetG)}` : ""}</span></p>
              {i.lots.length === 0 ? <p className="muted">No lot is recorded for this item (it has no stock reserved yet, or it was cancelled).</p> : <ul style={{ margin: "4px 0 0 18px" }}>{i.lots.map((l) => <Lot key={l.batchId} l={l} />)}</ul>}
            </div>
          ))}
        </section>
      )}
      {searched && !isOrder && lots.length === 0 && <p className="card" style={{ padding: 18 }} role="status">No lot code in your stores contains that text.</p>}
      {lots.map((t) => (
        <section key={t.lot.batchId} className="card pad" style={{ marginBottom: 14 }} aria-label={`Lot ${t.lot.lotCode}`}>
          <h2 style={{ fontSize: 18 }}>{t.lot.lotCode ?? `Batch ${t.lot.batchId}`} <span className="muted" style={{ fontWeight: 400 }}>· {t.lot.productName} · {t.lot.store.replace("FreshCatch - ", "")}</span></h2>
          <p className="muted">{t.lot.origin ?? "origin not recorded"} · supplier {t.lot.supplier ?? "not recorded"} · landed {when(t.lot.landedAt)} · received {formatWeight(t.lot.grossReceived)} · {formatWeight(t.usedG)} taken by orders · {formatWeight(t.lot.onHandG)} in store, {formatWeight(t.lot.reservedG)} reserved</p>
          {t.orders.length === 0 ? <p className="muted" style={{ marginTop: 8 }}>No order has taken stock from this lot.</p> : (
            <div style={{ overflowX: "auto", marginTop: 8 }}><table className="t"><caption className="visually-hidden">Orders that took stock from this lot</caption><thead><tr><th scope="col">Order</th><th scope="col">Customer</th><th scope="col">Day</th><th scope="col">Status</th><th scope="col">From this lot</th></tr></thead>
              <tbody>{t.orders.map((o) => <tr key={o.orderId}><th scope="row"><Link href={`/admin/orders/${o.orderId}`}>#{o.orderId}</Link></th><td>{o.customer}</td><td>{day(o.slotDay)}</td><td>{status(o.status)}</td><td>{formatWeight(o.grams)}</td></tr>)}</tbody></table></div>
          )}
        </section>
      ))}
    </>
  );
}
