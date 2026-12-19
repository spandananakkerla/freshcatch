import Link from "next/link";
import TargetMargin from "@/frontend/components/admin/TargetMargin";
import { formatRupees } from "@/shared/format";
import { PRICING_LABEL, type PricingStatus } from "@/shared/rules/procurement";
import type { PricingRow } from "@/shared/types/procurement";

export default function AdminPricingView({ rows, target, canSetTarget }: { rows: PricingRow[]; target: number; canSetTarget: boolean }) {
  const loss = rows.filter((r) => r.status === "LOSS").length, low = rows.filter((r) => r.status === "LOW").length, unknown = rows.filter((r) => r.status === "UNKNOWN").length;
  return (
    <>
      <div className="ttl"><h1>Pricing check</h1><p>Each selling price against what that cut costs: the cost per kg as received divided by the cut's yield, from the latest lot. A price below cost, or below the target margin, is flagged with the price that would reach the target. Costs marked as an estimate are demo figures, not invoices.</p></div>
      <div className="card pad" style={{ marginBottom: 14 }}><TargetMargin target={target} canSet={canSetTarget} /></div>
      <dl className="kpis" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", margin: "0 0 14px" }}>
        {[["Priced below cost", String(loss), "needs attention now"], ["Margin below target", String(low), `under ${target}%`], ["No cost known", String(unknown), "enter a cost when stock arrives"]].map(([k, v, s]) => <div key={k} className="card kpi"><dt style={{ fontSize: 13, opacity: 0.75 }}>{k}</dt><dd style={{ margin: 0 }}><b style={{ fontSize: 22 }}>{v}</b></dd><dd className="muted" style={{ margin: 0, fontSize: 12 }}>{s}</dd></div>)}
      </dl>
      <div style={{ overflowX: "auto" }}>
        <table className="t"><caption className="visually-hidden">Selling prices against cost, lowest margin first</caption>
          <thead><tr><th scope="col">Product</th><th scope="col">Cut</th><th scope="col">Price per kg</th><th scope="col">Cost per kg of the cut</th><th scope="col">Margin</th><th scope="col">Status</th><th scope="col">Price for {target}%</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.cutId}>
              <th scope="row"><Link href={`/admin/price-history?product=${r.productId}`}>{r.product}</Link></th><td>{r.cut}</td><td>{formatRupees(r.pricePerKgPaise)}</td>
              <td>{r.costNetPaise === null ? <span className="muted">not known</span> : <>{formatRupees(r.costNetPaise)}{r.costEstimated ? <span className="muted" title="A demo estimate, not an invoice"> (estimate)</span> : null}</>}</td>
              <td>{r.marginPct === null ? "–" : `${r.marginPct}%`}</td>
              <td>{r.status === "UNKNOWN" ? <span className="muted">no cost</span> : r.status === "OK" ? PRICING_LABEL.OK : <span className="tag-warn">{PRICING_LABEL[r.status as PricingStatus]}</span>}</td>
              <td>{r.suggestedPaise === null || r.status === "OK" ? "–" : formatRupees(r.suggestedPaise)}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </>
  );
}
