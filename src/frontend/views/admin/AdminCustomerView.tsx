import Link from "next/link";
import ShowMore from "@/frontend/components/ui/ShowMore";
import { formatRupees } from "@/shared/format";
import { STATUS_LABEL, type OrderStatusKey } from "@/shared/order-labels";
import { STORE_TIME_ZONE } from "@/shared/rules/time";
import { TICKET_STATUS_LABEL, type TicketStatusKey } from "@/shared/types/support";
import type { AdminCustomerDetail } from "@/shared/types/admin";

const day = (d: Date) => new Intl.DateTimeFormat("en-IN", { timeZone: STORE_TIME_ZONE, day: "numeric", month: "short", year: "numeric" }).format(d);

export default function AdminCustomerView({ customer: c, totalOrders, storeIds }: { customer: AdminCustomerDetail; totalOrders: number; storeIds: number[] }) {
  return (
    <>
      <p><Link href="/admin/customers" className="lk">‹ All customers</Link></p>
      <div className="ttl"><h1>{c.name}</h1><p>{c.email}{c.phone ? ` · ${c.phone}` : ""} · joined {day(c.joined)}</p></div>
      <div className="kpis">
        <div className="card kpi"><small>Orders</small><b>{c.orders}</b></div>
        <div className="card kpi"><small>Spent (not cancelled)</small><b>{formatRupees(c.spentPaise)}</b></div>
        <div className="card kpi"><small>Cancelled orders</small><b>{c.cancelled}</b></div>
        <div className="card kpi"><small>Open tickets</small><b>{c.openTickets}</b></div>
        <div className="card kpi"><small>Saved addresses</small><b>{c.addresses}</b></div>
      </div>
      <div className="grid2">
        <section className="card pad" aria-labelledby="co-h">
          <h2 id="co-h">Orders</h2>
          {c.recentOrders.length === 0 ? <p className="muted" style={{ marginTop: 8 }}>No orders yet.</p> : (
            <table className="t" style={{ marginTop: 8 }}>
              <thead><tr><th scope="col">Order</th><th scope="col">Placed</th><th scope="col">Store</th><th scope="col">Status</th><th scope="col">Total</th></tr></thead>
              <tbody>
                {c.recentOrders.map((o) => (
                  <tr key={o.id}>
                    <th scope="row">{storeIds.includes(o.storeId) ? <Link href={`/admin/orders/${o.id}`} className="lk">#{o.id}</Link> : <>#{o.id}</>}</th>
                    <td>{day(o.createdAt)}</td>
                    <td>{o.storeName.replace("FreshCatch - ", "")}</td>
                    <td>{STATUS_LABEL[o.status as OrderStatusKey] ?? o.status}</td>
                    <td>{formatRupees(o.totalPaise)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <ShowMore shown={c.recentOrders.length} total={totalOrders} noun="orders" href={(n) => `/admin/customers/${c.id}?limit=${n}`} />
        </section>
        <section className="card pad" aria-labelledby="ct-h">
          <h2 id="ct-h">Support tickets</h2>
          {c.tickets.length === 0 ? <p className="muted" style={{ marginTop: 8 }}>No tickets.</p> : (
            <ul style={{ marginTop: 8, display: "grid", gap: 8 }}>
              {c.tickets.map((t) => <li key={t.id}><Link href={`/admin/support/${t.id}`} className="lk">#{t.id}</Link> {t.summary.slice(0, 70)} <span className="muted">· {TICKET_STATUS_LABEL[t.status as TicketStatusKey]} · {day(t.createdAt)}</span></li>)}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
