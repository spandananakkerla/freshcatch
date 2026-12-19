import Link from "next/link";
import { ChartCard, ColumnChart, RankedBars } from "@/frontend/components/admin/Charts";
import { formatRupees, formatWeight } from "@/shared/format";
import type { WasteReport } from "@/shared/types/traceability";

const kg = (g: number) => `${(g / 1000).toFixed(1)} kg`;

export default function AdminWastageView({ r, days, all, canAll, names }: { r: WasteReport; days: number; all: boolean; canAll: boolean; names: string[] }) {
  const href = (d: number, a: boolean) => `/admin/wastage?days=${d}${a ? "&scope=all" : ""}`;
  const chip = (label: string, to: string, on: boolean) => <li key={label}><Link href={to} className={on ? "chip on" : "chip"} aria-current={on ? "true" : undefined}>{label}</Link></li>;
  return (
    <>
      <div className="ttl"><h1>Wastage</h1><p>{names.join(", ")} · the last {days} days. Wasted stock is what was written off as spoiled or missing, plus what was unsold at the end of the day. Weights are as received (before trimming).</p></div>
      <ul className="chips" aria-label="Period and stores" style={{ display: "flex", gap: 8, flexWrap: "wrap", listStyle: "none", padding: 0, margin: "0 0 14px" }}>
        {chip("7 days", href(7, all), days === 7)}{chip("30 days", href(30, all), days === 30)}{chip("90 days", href(90, all), days === 90)}
        {canAll && chip("This store", href(days, false), !all)}{canAll && chip("All my stores", href(days, true), all)}
      </ul>
      <dl className="kpis" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", margin: 0 }}>
        {[["Received", formatWeight(r.receivedG), "stock entered"], ["Wasted", formatWeight(r.wastedG), "spoiled, missing or unsold"], ["Waste rate", `${r.wastePct}%`, "wasted as a share of received"]].map(([k, v, s]) => <div key={k} className="card kpi"><dt style={{ fontSize: 13, opacity: 0.75 }}>{k}</dt><dd style={{ margin: 0 }}><b style={{ fontSize: 22 }}>{v}</b></dd><dd className="muted" style={{ margin: 0, fontSize: 12 }}>{s}</dd></div>)}
      </dl>
      {r.cost && (
        <dl className="kpis" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", margin: "14px 0 0" }}>
          {[["Cost of wasted stock", formatRupees(r.cost.wastedPaise), r.cost.unknownG > 0 ? `${formatWeight(r.cost.unknownG)} more had no cost recorded` : "from the cost of each lot"], ["Cost of stock received", formatRupees(r.cost.receivedPaise), "lots with a cost"], ["Waste as a share of cost", r.cost.receivedPaise > 0 ? `${Math.round((r.cost.wastedPaise / r.cost.receivedPaise) * 1000) / 10}%` : "–", "of what was bought"]].map(([k, v, s]) => <div key={k} className="card kpi"><dt style={{ fontSize: 13, opacity: 0.75 }}>{k}</dt><dd style={{ margin: 0 }}><b style={{ fontSize: 22 }}>{v}</b></dd><dd className="muted" style={{ margin: 0, fontSize: 12 }}>{s}</dd></div>)}
        </dl>
      )}
      <div style={{ display: "grid", gap: 14, gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", marginTop: 14 }}>
        <ChartCard wide title="Wasted stock per day" subtitle="kg, as received"><ColumnChart label="Wasted stock per day" fmt={(v) => `${+(v / 1000).toFixed(1)} kg`} points={r.byDay.map((d) => ({ label: d.label, value: d.grams }))} /></ChartCard>
        <ChartCard title="Why it was wasted" subtitle="Reasons, largest first"><RankedBars label="Waste reasons" fmt={kg} rows={r.byReason.map((x) => ({ name: x.name, value: x.grams }))} /></ChartCard>
        {r.cost && <ChartCard title="Cost of waste by product" subtitle="Rupees, from each lot's cost"><RankedBars label="Cost of waste by product" fmt={formatRupees} rows={r.cost.byProduct.slice(0, 8).map((x) => ({ name: x.name, value: x.paise }))} /></ChartCard>}
        <ChartCard title="Products wasted most" subtitle="kg wasted · share of what was received"><RankedBars label="Waste by product" fmt={kg} rows={r.byProduct.slice(0, 8).map((x) => ({ name: x.name, value: x.wastedG, extra: `${x.pct}% of ${formatWeight(x.receivedG)} received` }))} /></ChartCard>
      </div>
      <details style={{ marginTop: 14 }}><summary><b>Every product</b></summary>
        <div style={{ overflowX: "auto" }}><table className="t" style={{ marginTop: 8 }}><caption className="visually-hidden">Waste by product</caption><thead><tr><th scope="col">Product</th><th scope="col">Received</th><th scope="col">Wasted</th><th scope="col">Rate</th></tr></thead>
          <tbody>{r.byProduct.map((p) => <tr key={p.name}><th scope="row">{p.name}</th><td>{formatWeight(p.receivedG)}</td><td>{formatWeight(p.wastedG)}</td><td>{p.pct}%</td></tr>)}{r.byProduct.length === 0 && <tr><td colSpan={4} className="muted">Nothing was wasted in this period.</td></tr>}</tbody></table></div>
      </details>
    </>
  );
}
