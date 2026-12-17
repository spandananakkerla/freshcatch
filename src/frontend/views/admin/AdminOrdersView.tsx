import Link from "next/link";
import ShowMore from "@/frontend/components/ui/ShowMore";
import { formatRupees } from "@/shared/format";
import { STATUS_LABEL, STATUS_STEPS, type OrderStatusKey } from "@/shared/order-labels";
import { STORE_TIME_ZONE, dayWord } from "@/shared/rules/time";
import type { AdminOrderRow } from "@/shared/types/admin";

const when = (d: Date) => new Intl.DateTimeFormat("en-IN", { timeZone: STORE_TIME_ZONE, day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true }).format(d);
const dayOf = (d: Date) => dayWord(d) ?? new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", day: "numeric", month: "short" }).format(d);

export default function AdminOrdersView({ orders, total, day, status, scope, canSeeAll, storeName }: { orders: AdminOrderRow[]; total: number; day: "today" | "tomorrow" | "all"; status: OrderStatusKey | null; scope: "this" | "all"; canSeeAll: boolean; storeName: string }) {
  const q = (d: string, s: string | null, sc: string = scope, limit?: number) => `/admin/orders?day=${d}${s ? `&status=${s}` : ""}${sc === "all" ? "&scope=all" : ""}${limit ? `&limit=${limit}` : ""}`;
  return (
    <>
      <div className="ttl"><h1>Orders</h1><p>Newest first. Move an order one step at a time; cancelling returns its stock and slot place.</p></div>
      {canSeeAll && (
        <div className="tools" role="group" aria-label="Which stores">
          <Link href={q(day, status, "this")} className={`chip${scope === "this" ? " on" : ""}`}>This store ({storeName.replace("FreshCatch - ", "")})</Link>
          <Link href={q(day, status, "all")} className={`chip${scope === "all" ? " on" : ""}`}>All my stores</Link>
        </div>
      )}
      <div className="tools" role="group" aria-label="Delivery day">
        {(["today", "tomorrow", "all"] as const).map((d) => <Link key={d} href={q(d, status)} className={`chip${day === d ? " on" : ""}`} aria-current={day === d ? "true" : undefined}>{d === "all" ? "All days" : d === "today" ? "Today" : "Tomorrow"}</Link>)}
      </div>
      <div className="tools" role="group" aria-label="Status">
        <Link href={q(day, null)} className={`chip${!status ? " on" : ""}`}>Any status</Link>
        {[...STATUS_STEPS, "CANCELLED" as OrderStatusKey].map((s) => <Link key={s} href={q(day, s)} className={`chip${status === s ? " on" : ""}`}>{STATUS_LABEL[s]}</Link>)}
      </div>
      {orders.length === 0 ? <p className="card pad muted">No orders match.</p> : (
        <div className="card" style={{ overflowX: "auto" }}>
          <table className="t">
            <caption className="visually-hidden">Orders</caption>
            <thead><tr><th scope="col">Order</th><th scope="col">Customer</th>{scope === "all" && <th scope="col">Store</th>}<th scope="col">Delivery</th><th scope="col">Packs</th><th scope="col" className="num">Total</th><th scope="col">Status</th></tr></thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <th scope="row" style={{ textTransform: "none", letterSpacing: 0, fontSize: 15 }}><Link href={`/admin/orders/${o.id}`} className="lk">#{o.id}</Link><br /><span className="muted" style={{ fontWeight: 400 }}>{when(o.createdAt)}</span></th>
                  <td>{o.customer}</td>{scope === "all" && <td>{o.storeName.replace("FreshCatch - ", "")}</td>}
                  <td>{dayOf(o.slotDate)}, {o.slotLabel}</td>
                  <td>{o.packs}</td>
                  <td className="num">{formatRupees(o.totalPaise)}</td>
                  <td>
                    <span className={`pill ${o.status === "CANCELLED" ? "bad" : o.status === "DELIVERED" ? "ok" : "info"}`}><i />{STATUS_LABEL[o.status]}</span>
                    {o.scheduled && <><br /><span className="muted">waiting for stock</span></>}
                    {o.needsAttention && <><br /><span className="tag-warn">needs attention</span></>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <ShowMore shown={orders.length} total={total} noun="orders" step={25} href={(n) => q(day, status, scope, n)} />
    </>
  );
}
