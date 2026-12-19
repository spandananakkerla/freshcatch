import { BatchActions, ReceiveForm } from "@/frontend/components/admin/StockForms";
import { formatRupees, formatWeight } from "@/shared/format";
import { CATEGORY_LABELS } from "@/shared/labels";
import { STORE_TIME_ZONE } from "@/shared/rules/time";
import type { AdminStockRow } from "@/shared/types/admin";

const clock = (d: Date | null) => (d ? new Intl.DateTimeFormat("en-IN", { timeZone: STORE_TIME_ZONE, hour: "numeric", minute: "2-digit", hour12: true }).format(d) : "-");

export default function AdminStockView({ rows, storeName, isDemo }: { rows: AdminStockRow[]; storeName: string; isDemo: boolean }) {
  const planning = rows.filter((r) => r.tomorrowDemandG > 0);
  return (
    <>
      <div className="ttl"><h1>Daily stock</h1><p>{storeName}. Enter what arrived today, in kg of the whole animal or fish as received (gross). Fresh stock expires at the end of the day.</p></div>
      <p style={{ margin: "0 0 12px", display: "flex", gap: 10, flexWrap: "wrap" }}><a className="btn out sm2" href="/api/admin/stock/export?kind=stock" download>Download today&apos;s stock (CSV)</a><a className="btn out sm2" href="/api/admin/stock/export?kind=movements" download>Download stock changes, last 30 days (CSV)</a></p>
      <p className="hint" style={{ margin: "0 0 12px" }}>The usual daily stock is added by itself on the first visit each day. You can still add stock, remove spoiled stock or correct a count here.</p>
      <details className="card pad" style={{ marginBottom: 12 }}>
        <summary><b>What do available, reserved and in store mean?</b></summary>
        <ul style={{ display: "grid", gap: 4, marginTop: 8 }}>
          <li><b>In store:</b> the stock physically in the store right now.</li>
          <li><b>Reserved for orders:</b> the part of it already set aside for customers who have ordered but not yet received their order.</li>
          <li><b>Available:</b> what is left for new orders (in store minus reserved).</li>
          <li><b>Board shows up to:</b> the weight customers can buy, after trimming. Stock here is counted as received (raw); the board shows available stock times the best cut&apos;s yield, so it is always less. A cut with a lower yield takes more stock per kg ordered.</li>
          <li><b>Remove spoiled stock:</b> takes stock that has spoiled or gone missing off the list so the numbers stay true. Reserved stock cannot be removed.</li>
        </ul>
      </details>

      {planning.length > 0 && (
        <section className="card pad" aria-labelledby="plan-h">
          <h2 id="plan-h">Planning: already ordered for later days</h2>
          <p className="hint">Customers have ordered these for tomorrow. Bring in at least this much extra, on top of your usual amount.</p>
          <ul style={{ display: "grid", gap: 4, marginTop: 8 }}>
            {planning.map((r) => <li key={r.productId}><b>{r.name}</b>: {formatWeight(r.tomorrowDemandG)}{r.targetG ? <span className="muted"> (usual {formatWeight(r.targetG)}, so about {formatWeight(r.targetG + r.tomorrowDemandG)} in total)</span> : null}</li>)}
          </ul>
        </section>
      )}

      {rows.map((r) => (
        <section key={r.productId} className="card pad stk" aria-labelledby={`p-${r.productId}`}>
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
            <h2 id={`p-${r.productId}`}>{r.name} <span className="muted" style={{ fontSize: 15, fontWeight: 400 }}>{CATEGORY_LABELS[r.category]}</span></h2>
            <p>
              <b>{formatWeight(r.freeG)}</b> available · {formatWeight(r.reservedG)} reserved for orders · {formatWeight(r.onHandG)} in store
              {r.freeG > 0 ? <> · <span title="What customers see on the Catch Board: available stock after trimming, for the cut with the best yield.">board shows up to <b>{formatWeight(r.boardNetG)}</b></span></> : null}
              {r.stockValuePaise !== null && r.onHandG > 0 ? <> · stock cost <b>{formatRupees(r.stockValuePaise)}</b></> : null}
              {r.tomorrowDemandG > 0 ? <> · <b>{formatWeight(r.tomorrowDemandG)}</b> needed for later</> : null}
            </p>
          </div>
          {r.batches.length === 0 && <p className="tag-warn" style={{ margin: "6px 0" }}>No stock entered today. Customers see this product as sold out.</p>}
          {r.batches.length > 0 && (
            <div style={{ overflowX: "auto" }}>
              <table className="t">
                <caption className="visually-hidden">Batches of {r.name}</caption>
                <thead><tr><th scope="col">Batch</th><th scope="col">Landed</th><th scope="col">Origin</th><th scope="col" className="num">Received</th><th scope="col" className="num">In store</th><th scope="col" className="num">Reserved</th>{r.stockValuePaise !== null && <th scope="col" className="num">Cost per kg</th>}<th scope="col">Change</th></tr></thead>
                <tbody>
                  {r.batches.map((b) => (
                    <tr key={b.id}>
                      <td>#{b.id}</td><td>{clock(b.landedAt)}</td><td>{b.origin ?? "-"}</td>
                      <td className="num">{formatWeight(b.grossReceived)}</td><td className="num">{formatWeight(b.onHandG)}</td><td className="num">{formatWeight(b.reservedG)}</td>{r.stockValuePaise !== null && <td className="num">{b.costPerKgPaise === null ? <span className="muted">not recorded</span> : <>{formatRupees(b.costPerKgPaise)}{b.costEstimated ? <span className="muted" title="A demo estimate, not a real invoice"> (estimate)</span> : null}</>}</td>}
                      <td><BatchActions batch={b} name={r.name} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div style={{ marginTop: 12 }}><ReceiveForm productId={r.productId} name={r.name} usualLandingTime={r.usualLandingTime} lastOrigin={r.lastOrigin} lastCostPerKgPaise={r.stockValuePaise !== null ? r.lastCostPerKgPaise : null} showCost={r.stockValuePaise !== null} /></div>
        </section>
      ))}
    </>
  );
}
