import Link from "next/link";
import InsightsSection from "@/frontend/views/admin/InsightsSection";
import type { Insights } from "@/shared/types/insights";
import { formatRupees, formatWeight } from "@/shared/format";
import { STATUS_LABEL, type OrderStatusKey } from "@/shared/order-labels";
import type { DashboardData } from "@/shared/types/admin";

export default function AdminDashboardView({ data, storeName, email, perms, denied = false, roleName, insights = null, days = 30, all = false, canAll = false }: { data: DashboardData; storeName: string; email: string; perms: string[]; denied?: boolean; roleName?: string; insights?: Insights | null; days?: number; all?: boolean; canAll?: boolean }) {
  const showRevenue = perms.includes("overview.revenue");
  const active = data.todayTotal - (data.todayByStatus.DELIVERED ?? 0) - (data.todayByStatus.CANCELLED ?? 0);
  return (
    <>
      <div className="ttl"><h1>Dashboard</h1><p>{storeName} · signed in as {email}{roleName ? ` · ${roleName}` : ""}</p></div>
      {denied && <p className="warnbox" role="alert" style={{ marginBottom: 12 }}>Your role does not include that page. Ask an owner if you need it.</p>}
      <div className="kpis">
        <div className="card kpi"><small>Orders today</small><b>{data.todayTotal}</b></div>
        <div className="card kpi"><small>Still to deliver</small><b>{active}</b></div>
        {showRevenue && <div className="card kpi"><small>Sales today</small><b>{formatRupees(data.todayRevenuePaise)}</b></div>}
        <div className="card kpi"><small>Booked for tomorrow</small><b>{data.scheduledTomorrow}</b></div>
        {perms.includes("tickets.view") && <Link href="/admin/support" className="card kpi"><small>Open support tickets</small><b>{data.openTickets}</b></Link>}
        {perms.includes("customers.view") && <Link href="/admin/customers" className="card kpi"><small>Customers</small><b>{data.customers}</b></Link>}
        {perms.includes("customers.view") && <Link href="/admin/customers" className="card kpi"><small>New customers (7 days)</small><b>{data.newCustomers7d}</b></Link>}
      </div>
      {(data.needsAttention > 0 || data.noStockToday.length > 0) && (
        <section className="warnbox" role="status" style={{ marginBottom: 18 }}>
          {data.needsAttention > 0 && <p>{data.needsAttention} order{data.needsAttention === 1 ? "" : "s"} need attention. <Link href="/admin/orders" className="lk">Open orders</Link></p>}
          {data.noStockToday.length > 0 && <p>No stock entered today for: {data.noStockToday.join(", ")}. <Link href="/admin/stock" className="lk">Enter stock</Link></p>}
        </section>
      )}
      <div className="grid2">
        <section className="card pad" aria-labelledby="od-h">
          <h2 id="od-h">Today&apos;s orders by status</h2>
          {data.todayTotal === 0 ? <p className="muted" style={{ marginTop: 8 }}>No orders for today yet.</p> : (
            <dl className="sumlist" style={{ marginTop: 8 }}>
              {(Object.keys(data.todayByStatus) as OrderStatusKey[]).map((s) => <div key={s}><dt>{STATUS_LABEL[s]}</dt><dd>{data.todayByStatus[s]}</dd></div>)}
            </dl>
          )}
        </section>
        <section className="card pad" aria-labelledby="sf-h">
          <h2 id="sf-h">Slot bookings today</h2>
          <div className="bars" style={{ marginTop: 10 }}>
            {data.slotFill.map((s) => (
              <div key={s.label}><span>{s.label}</span><i aria-hidden="true"><b style={{ width: `${Math.min(100, (s.booked / Math.max(1, s.capacity)) * 100)}%` }} /></i><span>{s.booked} / {s.capacity}</span></div>
            ))}
          </div>
        </section>
      </div>
      {showRevenue && <section className="card pad" aria-labelledby="wk-h" style={{ marginBottom: 18 }}>
        <h2 id="wk-h">Last 7 days</h2>
        <p className="muted" style={{ marginTop: 4 }}>By delivery day. Cancelled orders are not counted in sales.</p>
        <table className="t" style={{ marginTop: 10 }}>
          <thead><tr><th scope="col">Day</th><th scope="col">Orders</th><th scope="col">Cancelled</th><th scope="col">Sales</th></tr></thead>
          <tbody>
            {data.week.map((d, i) => (
              <tr key={d.label}><th scope="row">{d.label}{i === data.week.length - 1 ? " (today)" : ""}</th><td>{d.orders}</td><td>{d.cancelled}</td><td>{formatRupees(d.revenuePaise)}</td></tr>
            ))}
            <tr><th scope="row">Total</th><td>{data.week.reduce((s, d) => s + d.orders, 0)}</td><td>{data.week.reduce((s, d) => s + d.cancelled, 0)}</td><td><b>{formatRupees(data.week.reduce((s, d) => s + d.revenuePaise, 0))}</b></td></tr>
          </tbody>
        </table>
      </section>}
      <section className="card pad" aria-labelledby="ls-h">
        <h2 id="ls-h">Running low</h2>
        {data.lowStock.length === 0 ? <p className="muted" style={{ marginTop: 8 }}>Nothing is running low.</p> : (
          <ul style={{ marginTop: 8, display: "grid", gap: 4 }}>{data.lowStock.map((l) => <li key={l.name}><b>{l.name}</b>: {formatWeight(Math.max(0, l.freeG))} free</li>)}</ul>
        )}
      </section>
      {insights && <InsightsSection m={insights} days={days} all={all} canAll={canAll} />}
    </>
  );
}
