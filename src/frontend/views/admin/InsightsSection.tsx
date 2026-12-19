import Link from "next/link";
import { ChartCard, ColumnChart, RankedBars, SegmentedBar } from "@/frontend/components/admin/Charts";
import { formatRupees, formatWeight } from "@/shared/format";
import type { Insights } from "@/shared/types/insights";

const compact = (paise: number) => { const r = paise / 100; return r >= 100000 ? `₹${+(r / 100000).toFixed(1)}L` : r >= 10000 ? `₹${+(r / 1000).toFixed(1)}K` : formatRupees(paise); };
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "–");
const STATUS: Record<string, string> = { PLACED: "Placed", CONFIRMED: "Confirmed", PACKING: "Packing", PACKED: "Packed", OUT_FOR_DELIVERY: "Out for delivery", DELIVERED: "Delivered", CANCELLED: "Cancelled" };
const PAY: Record<string, string> = { CARD: "Card", WALLET: "Wallet", NETBANKING: "Net banking", COD: "Cash on delivery" };
const CAT: Record<string, string> = { FISH: "Fish", CHICKEN: "Chicken", MUTTON: "Mutton", PRAWNS: "Prawns" };
const TICKET: Record<string, string> = { OPEN: "Open", IN_PROGRESS: "In progress", RESOLVED: "Resolved", CLOSED: "Closed" };
const slotName = (hhmm: string) => { const h = Number(hhmm.slice(0, 2)); return `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`; };

/** The sales, items, slots, stores and support charts under the dashboard cards (D-191). */
export default function InsightsSection({ m, days, all, canAll }: { m: Insights; days: number; all: boolean; canAll: boolean }) {
  const s = m.summary;
  const href = (d: number, a: boolean) => `/admin?days=${d}${a ? "&scope=all" : ""}#insights`;
  const cards: Array<[string, string, string]> = [
    ["Orders", String(s.orders), `${s.orders7d} in the last 7 days`],
    ["Sales", formatRupees(s.revenuePaise), `${formatRupees(s.revenue7d)} in the last 7 days`],
    ["Average order", formatRupees(s.aovPaise), "excluding cancelled"],
    ["Meat and fish sold", formatWeight(s.netGrams), `${s.itemsSold} items, net weight`],
    ["Customers", String(s.customers), `${s.newCustomers} new in this period`],
    ["Cancelled", String(s.cancelled), `${formatRupees(s.cancelledPaise)} · ${s.cancelRatePct}% of orders`],
    ["Delivery fees", formatRupees(s.deliveryFeesPaise), "collected, excluding cancelled"],
    ["Wasted stock", formatWeight(m.wasteGrams), "written off as spoiled"],
    ["Reviews", m.reviews.average === null ? "–" : `${m.reviews.average} / 5`, `${m.reviews.count} reviews in total`],
    ["Support tickets", String(m.tickets.open), `${m.tickets.open} open of ${m.tickets.total}`],
  ];
  const chip = (label: string, d: number, a: boolean, on: boolean) => <Link key={label} href={href(d, a)} className={on ? "chip on" : "chip"} aria-current={on ? "true" : undefined} scroll={false}>{label}</Link>;
  return (
    <section id="insights" aria-labelledby="ins-h" style={{ marginTop: 22 }}>
      <h2 id="ins-h">Sales and activity</h2>
      <p className="muted" style={{ margin: "4px 0 10px" }}>{m.storeNames.join(", ")} · the last {m.days} days · orders by delivery day, cancelled orders left out of sales</p>
      <ul className="chips" aria-label="Period and stores" style={{ display: "flex", gap: 8, flexWrap: "wrap", listStyle: "none", padding: 0, margin: "0 0 14px" }}>
        {[chip("7 days", 7, all, days === 7), chip("30 days", 30, all, days === 30), chip("90 days", 90, all, days === 90), ...(canAll ? [chip("This store", days, false, !all), chip("All my stores", days, true, all)] : [])].map((c, i) => <li key={i}>{c}</li>)}
      </ul>
      <dl className="kpis" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", margin: 0 }}>
        {cards.map(([k, v, sub]) => <div key={k} className="card kpi"><dt style={{ fontSize: 13, opacity: 0.75 }}>{k}</dt><dd style={{ margin: 0 }}><b style={{ fontSize: 22 }}>{v}</b></dd><dd className="muted" style={{ margin: 0, fontSize: 12 }}>{sub}</dd></div>)}
      </dl>
      <div style={{ display: "grid", gap: 14, gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", marginTop: 14 }}>
        <ChartCard wide title="Sales per day" subtitle={`${formatRupees(m.daily.reduce((a, d) => a + d.revenuePaise, 0))} in total`}>
          <ColumnChart label="Sales per day" fmt={compact} points={m.daily.map((d) => ({ label: d.label, value: d.revenuePaise }))} />
          <details style={{ marginTop: 8 }}><summary>Show the numbers</summary>
            <div style={{ overflowX: "auto" }}><table className="t"><caption className="visually-hidden">Orders and sales per day</caption><thead><tr><th scope="col">Day</th><th scope="col">Orders</th><th scope="col">Sales</th></tr></thead><tbody>{m.daily.map((d) => <tr key={d.date}><th scope="row">{d.label}</th><td>{d.orders}</td><td>{formatRupees(d.revenuePaise)}</td></tr>)}</tbody></table></div>
          </details>
        </ChartCard>
        <ChartCard title="Orders by status" subtitle="Number of orders"><RankedBars label="Orders by status" fmt={String} rows={m.byStatus.map((r) => ({ name: STATUS[r.name] ?? r.name, value: r.value, extra: `${pct(r.value, s.orders)} of orders · ${formatRupees(Number(r.extra))}` }))} /></ChartCard>
        <ChartCard title="Payment methods" subtitle="Orders, excluding cancelled"><RankedBars label="Orders by payment method" fmt={String} rows={m.payments.map((r) => ({ name: PAY[r.name] ?? r.name, value: r.value, extra: formatRupees(Number(r.extra)) }))} /></ChartCard>
        <ChartCard title="Top products by sales" subtitle="Top 8, excluding cancelled orders"><RankedBars label="Top products by sales" fmt={formatRupees} rows={m.topProducts.map((p) => ({ name: p.name, value: p.revenuePaise, extra: `${p.kg.toFixed(1)} kg · ${p.orders} orders · ${CAT[p.category] ?? p.category}` }))} /></ChartCard>
        <ChartCard title="Sales by category" subtitle="Share of sales"><SegmentedBar label="Sales by category" fmt={formatRupees} rows={m.categories.map((r) => ({ name: CAT[r.name] ?? r.name, value: r.value }))} /></ChartCard>
        <ChartCard title="Busiest delivery slots" subtitle="Orders by slot start time"><RankedBars label="Orders by slot" fmt={String} rows={m.slots.map((r) => ({ name: slotName(r.name), value: r.value }))} /></ChartCard>
        <ChartCard title="Why orders were cancelled" subtitle="Reasons given by customers"><RankedBars label="Cancel reasons" fmt={String} rows={m.cancelReasons} /></ChartCard>
        {m.stores.length > 1 && <ChartCard title="Sales by store" subtitle="Excluding cancelled orders"><RankedBars label="Sales by store" fmt={formatRupees} rows={m.stores} /></ChartCard>}
        <ChartCard title="Support tickets" subtitle="By status"><RankedBars label="Tickets by status" fmt={String} rows={m.tickets.byStatus.map((r) => ({ name: TICKET[r.name] ?? r.name, value: r.value }))} /></ChartCard>
        {m.ai && <ChartCard title="Jinn and AI" subtitle={`Last ${m.days} days`}>
          <RankedBars label="Jinn and AI" fmt={String} rows={[{ name: "Chat turns", value: m.ai.turns }, { name: "Answered by the basic mode", value: m.ai.basic }, { name: "Replaced by the safety checks", value: m.ai.replaced }, { name: "AI calls", value: m.ai.calls }]} />
          <p style={{ marginTop: 8 }}>AI spend: <b>${(m.ai.costMicroUsd / 1_000_000).toFixed(3)}</b></p>
        </ChartCard>}
      </div>
    </section>
  );
}
