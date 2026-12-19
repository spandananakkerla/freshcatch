import Link from "next/link";
import { formatWeight } from "@/shared/format";
import type { SupplierPerfRow } from "@/shared/types/procurement";

const BAND: Record<string, string> = { GOOD: "Good", WATCH: "Watch", POOR: "Poor", NONE: "No deliveries" };

export default function AdminSupplierPerformanceView({ rows, days, all, canAll }: { rows: SupplierPerfRow[]; days: number; all: boolean; canAll: boolean }) {
  const href = (d: number, a: boolean) => `/admin/supplier-performance?days=${d}${a ? "&scope=all" : ""}`;
  const chip = (label: string, to: string, on: boolean) => <li key={label}><Link href={to} className={on ? "chip on" : "chip"} aria-current={on ? "true" : undefined}>{label}</Link></li>;
  return (
    <>
      <div className="ttl"><h1>Supplier scores</h1><p>How each supplier did over the last {days} days, from the deliveries recorded on the Receiving page. The score is out of 100: 40 for how much of what arrived was accepted, 30 for deliveries at or under 4 °C, and 30 for arriving by the day on its purchase order (left out when there were no dated orders). 85 or more is good, 65 to 84 means watch, below 65 is poor.</p></div>
      <ul className="chips" aria-label="Period and stores" style={{ display: "flex", gap: 8, flexWrap: "wrap", listStyle: "none", padding: 0, margin: "0 0 14px" }}>
        {chip("30 days", href(30, all), days === 30)}{chip("90 days", href(90, all), days === 90)}{chip("180 days", href(180, all), days === 180)}
        {canAll && chip("This store", href(days, false), !all)}{canAll && chip("All my stores", href(days, true), all)}
      </ul>
      {rows.length === 0 ? <p className="card" style={{ padding: 18 }}>No supplier yet. Add one on the Suppliers page.</p> : (
        <div style={{ overflowX: "auto" }}>
          <table className="t"><caption className="visually-hidden">Supplier scores</caption>
            <thead><tr><th scope="col">Supplier</th><th scope="col">Score</th><th scope="col">Deliveries</th><th scope="col">Rejected</th><th scope="col">Warm (over 4 °C)</th><th scope="col">Average temperature</th><th scope="col">On time</th><th scope="col">Price change</th><th scope="col">Wasted from its lots</th></tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.id} style={{ opacity: r.active ? 1 : 0.7 }}>
                <th scope="row">{r.name}{!r.active ? <span className="muted"> (off)</span> : null}</th>
                <td>{r.score === null ? <span className="muted">{BAND.NONE}</span> : r.band === "POOR" ? <span className="tag-warn">{r.score} · {BAND[r.band]}</span> : <>{r.score} · {BAND[r.band]}</>}</td>
                <td>{r.deliveries}</td><td>{r.weighedG > 0 ? `${Math.round((r.rejectedG / r.weighedG) * 1000) / 10}% (${formatWeight(r.rejectedG)})` : "–"}</td><td>{r.deliveries ? r.warmDeliveries : "–"}</td><td>{r.avgTempC === null ? "–" : `${r.avgTempC} °C`}</td>
                <td>{r.onTime + r.late === 0 ? <span className="muted">no dated orders</span> : `${r.onTime} of ${r.onTime + r.late}`}</td>
                <td>{r.priceChangePct === null ? "–" : r.priceChangePct >= 10 || r.priceChangePct <= -10 ? <span className="tag-warn">{r.priceChangePct > 0 ? "+" : ""}{r.priceChangePct}%</span> : `${r.priceChangePct > 0 ? "+" : ""}${r.priceChangePct}%`}</td>
                <td>{r.wasteG > 0 ? formatWeight(r.wasteG) : "–"}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      <p className="muted" style={{ marginTop: 10 }}>A supplier with few deliveries is easily moved by one bad day: read the score together with the number of deliveries.</p>
    </>
  );
}
