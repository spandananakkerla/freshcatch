import Link from "next/link";
import AutoRefresh from "@/frontend/components/orders/AutoRefresh";
import ShowMore from "@/frontend/components/ui/ShowMore";
import { formatRupees } from "@/shared/format";
import { STATUS_LABEL } from "@/shared/order-labels";
import { STORE_TIME_ZONE, dayWord } from "@/shared/rules/time";
import type { OrderSummary } from "@/shared/types/orders";

const dayText = (d: Date) => new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" }).format(d); // a stored calendar date
const when = (d: Date) => new Intl.DateTimeFormat("en-IN", { timeZone: STORE_TIME_ZONE, day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true }).format(d);

export default function OrdersView({ orders, total }: { orders: OrderSummary[]; total: number; limit: number }) {
  return (
    <div className="in page">
      <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link> › <span aria-current="page">Orders</span></nav>
      {orders.some((o) => o.status !== "DELIVERED" && o.status !== "CANCELLED" && !o.scheduledFor) && <AutoRefresh />}
      <div className="ttl"><h1>Your orders</h1><p>Newest first, by the day you placed them.</p></div>
      {orders.length === 0 ? (
        <div className="card pad" style={{ textAlign: "center", padding: "40px 20px", marginTop: 18 }}>
          <h2 style={{ fontSize: 26 }}>No orders yet</h2>
          <p className="muted" style={{ margin: "8px 0 16px" }}>When you place an order it will show up here.</p>
          <Link href="/products" className="btn">Browse products</Link>
        </div>
      ) : (
        <ul style={{ display: "grid", gap: 14, marginTop: 18 }}>
          {orders.map((o) => (
            <li key={o.id} className="card pad ordcard">
              <div>
                <b style={{ fontSize: 18 }}><Link href={`/orders/${o.id}`}>Order #{o.id}</Link></b>
                <p className="muted" style={{ fontSize: 14 }}>{when(o.createdAt)} · {o.storeName}</p>
                <p style={{ marginTop: 4 }}><b>Delivery: {dayWord(o.deliveryDate) ? `${dayWord(o.deliveryDate)}, ` : ""}{dayText(o.deliveryDate)}, {o.slotText}</b></p>
                <p style={{ marginTop: 4 }}>{o.itemNames.slice(0, 3).join(", ")}{o.itemNames.length > 3 ? ` and ${o.itemNames.length - 3} more` : ""} · {o.packs} {o.packs === 1 ? "pack" : "packs"}</p>
              </div>
              <div className="ordright">
                <span className={`pill ${o.status === "CANCELLED" ? "bad" : o.status === "DELIVERED" ? "ok" : "info"}`}><i />{o.scheduledFor ? `Scheduled for ${dayText(o.scheduledFor)}` : STATUS_LABEL[o.status]}</span>
                <b>{formatRupees(o.totalPaise)}</b>
                <Link href={`/orders/${o.id}`} className="lk">View details ›</Link>
              </div>
            </li>
          ))}
        </ul>
      )}
      <ShowMore shown={orders.length} total={total} noun="orders" href={(n) => `/orders?limit=${n}`} />
    </div>
  );
}
