import Link from "next/link";
import { ChartCard, ColumnChart } from "@/frontend/components/admin/Charts";
import { formatRupees } from "@/shared/format";
import type { PriceHistory } from "@/shared/types/procurement";

const when = (d: Date) => new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "2-digit" }).format(d);

export default function AdminPriceHistoryView({ products, history, days, selected }: { products: Array<{ id: number; name: string }>; history: PriceHistory | null; days: number; selected: number | null }) {
  const href = (d: number) => `/admin/price-history?product=${selected ?? ""}&days=${d}`;
  return (
    <>
      <div className="ttl"><h1>Price history</h1><p>What a product cost to buy over time, by supplier, from real lots (a lot whose cost is only a demo estimate is left out), and how its selling price was changed. Cost is per kg as received, before trimming.</p></div>
      <form method="get" className="card pad" style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "end", marginBottom: 14 }}>
        <div className="field" style={{ margin: 0, minWidth: 240 }}><label htmlFor="ph-p">Product</label><select id="ph-p" name="product" defaultValue={selected ?? ""} required><option value="">Choose...</option>{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
        <div className="field" style={{ margin: 0 }}><label htmlFor="ph-d">Period</label><select id="ph-d" name="days" defaultValue={days}><option value={30}>30 days</option><option value={90}>90 days</option><option value={180}>180 days</option></select></div>
        <button className="btn" type="submit">Show</button>
      </form>
      {!selected && <p className="muted">Choose a product to see its price history.</p>}
      {selected && !history && <p className="card" style={{ padding: 18 }} role="status">That product was not found.</p>}
      {history && (
        <>
          <h2 style={{ fontSize: 18 }}>{history.product.name} <span className="muted" style={{ fontWeight: 400 }}>· last {days} days</span></h2>
          {history.points.length === 0 ? <p className="card" style={{ padding: 18 }}>No real purchase cost was recorded for this product in this period.{history.estimatedLots > 0 ? ` ${history.estimatedLots} lots have only a demo estimate.` : ""} Enter a cost when stock arrives (Receiving or Add stock) and it will appear here.</p> : (
            <>
              {history.jump?.flagged && <p className="warnbox" role="alert" style={{ marginBottom: 12 }}>The latest price is <b>{history.jump.pct > 0 ? "up" : "down"} {Math.abs(history.jump.pct)}%</b> against the average of the lots before it. Check the supplier's invoice.</p>}
              <ChartCard wide title="Cost per kg of each lot" subtitle={`${history.points.length} lots · latest ${formatRupees(history.points[history.points.length - 1].costPerKgPaise)}${history.jump ? ` · ${history.jump.pct > 0 ? "+" : ""}${history.jump.pct}% against the earlier average` : ""}`}>
                <ColumnChart label="Cost per kg of each lot" fmt={(v) => formatRupees(Math.round(v))} points={history.points.map((p) => ({ label: p.label, value: p.costPerKgPaise }))} />
              </ChartCard>
              <div style={{ overflowX: "auto", marginTop: 14 }}><table className="t"><caption className="visually-hidden">Cost by supplier</caption><thead><tr><th scope="col">Supplier</th><th scope="col">Lots</th><th scope="col">Lowest</th><th scope="col">Average</th><th scope="col">Highest</th><th scope="col">Latest</th></tr></thead>
                <tbody>{history.bySupplier.map((s) => <tr key={s.supplier}><th scope="row">{s.supplier}</th><td>{s.count}</td><td>{formatRupees(s.min)}</td><td>{formatRupees(s.avg)}</td><td>{formatRupees(s.max)}</td><td>{formatRupees(s.last)}</td></tr>)}</tbody></table></div>
              <details style={{ marginTop: 12 }}><summary><b>Every lot</b> ({history.points.length})</summary>
                <div style={{ overflowX: "auto" }}><table className="t" style={{ marginTop: 8 }}><caption className="visually-hidden">Lots</caption><thead><tr><th scope="col">Day</th><th scope="col">Supplier</th><th scope="col">Cost per kg</th><th scope="col">Lot</th></tr></thead><tbody>{[...history.points].reverse().map((p, i) => <tr key={i}><td>{when(p.at)}</td><td>{p.supplier}</td><td>{formatRupees(p.costPerKgPaise)}</td><td className="muted">{p.lotCode ?? ""}</td></tr>)}</tbody></table></div></details>
            </>
          )}
          <h2 style={{ fontSize: 18, margin: "18px 0 8px" }}>Selling price changes</h2>
          {history.selling.length === 0 ? <p className="muted">No change of selling price is recorded for this product.</p> : (
            <div style={{ overflowX: "auto" }}><table className="t"><caption className="visually-hidden">Selling price changes</caption><thead><tr><th scope="col">When</th><th scope="col">Cut</th><th scope="col">From</th><th scope="col">To</th><th scope="col">By</th></tr></thead>
              <tbody>{history.selling.map((s, i) => <tr key={i}><td>{when(s.at)}</td><th scope="row">{s.cut || "Cut"}</th><td>{s.fromPaise === null ? "new" : formatRupees(s.fromPaise)}</td><td>{s.toPaise === null ? "–" : formatRupees(s.toPaise)}</td><td>{s.actor}</td></tr>)}</tbody></table></div>
          )}
          <p style={{ marginTop: 10 }}><Link href="/admin/pricing" className="lk">Check selling prices against cost ›</Link> · {[30, 90, 180].map((d) => <Link key={d} href={href(d)} className="lk" style={{ marginRight: 10 }}>{d} days</Link>)}</p>
        </>
      )}
    </>
  );
}
