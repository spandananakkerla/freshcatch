import Link from "next/link";
import ShowMore from "@/frontend/components/ui/ShowMore";
import { formatRupees } from "@/shared/format";
import type { GstReport, LedgerRow, LedgerSummary, MarginReport } from "@/shared/types/finance";

const when = (d: Date) => new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true }).format(d);
const day = (d: Date) => new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short" }).format(d);
const METHOD: Record<string, string> = { CARD: "Card", WALLET: "Wallet", NETBANKING: "Net banking", COD: "Cash on delivery" };
const STATUS: Record<string, string> = { SUCCESS: "Paid", COLLECTED: "Cash collected", PENDING: "To collect", FAILED: "Failed", REFUNDED: "Refunded" };

type Props = { days: number; all: boolean; canAll: boolean; canCost: boolean; limit: number; names: string[] } & ({ tab: "payments"; ledger: { rows: LedgerRow[]; total: number; summary: LedgerSummary }; report?: undefined; margin?: undefined } | { tab: "gst"; report: GstReport; ledger?: undefined; margin?: undefined } | { tab: "margin"; margin: MarginReport; ledger?: undefined; report?: undefined });

export default function AdminFinanceView(p: Props) {
  const href = (o: { tab?: string; days?: number; all?: boolean; limit?: number }) => { const q = new URLSearchParams({ tab: o.tab ?? p.tab, days: String(o.days ?? p.days) }); if (o.all ?? p.all) q.set("scope", "all"); if (o.limit) q.set("limit", String(o.limit)); return `/admin/finance?${q}`; };
  const dl = (kind: string) => `/api/admin/finance/export?kind=${kind}&days=${p.days}${p.all ? "&scope=all" : ""}`;
  const chip = (label: string, to: string, on: boolean) => <li key={label}><Link href={to} className={on ? "chip on" : "chip"} aria-current={on ? "true" : undefined}>{label}</Link></li>;
  return (
    <>
      <div className="ttl"><h1>Payments and GST</h1><p>{p.names.join(", ")} · the last {p.days} days, by delivery day. All payments here are simulated for the demo; the figures work the same way for real ones.</p></div>
      <ul className="chips" aria-label="Choose" style={{ display: "flex", gap: 8, flexWrap: "wrap", listStyle: "none", padding: 0, margin: "0 0 14px" }}>
        {chip("Payments and refunds", href({ tab: "payments" }), p.tab === "payments")}{chip("GST report", href({ tab: "gst" }), p.tab === "gst")}{p.canCost && chip("Margin", href({ tab: "margin" }), p.tab === "margin")}
        {chip("7 days", href({ days: 7 }), p.days === 7)}{chip("30 days", href({ days: 30 }), p.days === 30)}{chip("90 days", href({ days: 90 }), p.days === 90)}
        {p.canAll && chip("This store", href({ all: false }), !p.all)}{p.canAll && chip("All my stores", href({ all: true }), p.all)}
      </ul>
      {p.tab === "margin" ? (
        <>
          <dl className="kpis" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", margin: 0 }}>
            {[["Goods sold", formatRupees(p.margin.totals.salesPaise), `${p.margin.itemsCounted} items with a cost`], ["Cost of that stock", formatRupees(p.margin.totals.costPaise), "what the lots cost to buy"], ["Gross margin", formatRupees(p.margin.totals.marginPaise), p.margin.totals.marginPct === null ? "" : `${p.margin.totals.marginPct}% of sales`]].map(([k, v, s]) => <div key={k} className="card kpi"><dt style={{ fontSize: 13, opacity: 0.75 }}>{k}</dt><dd style={{ margin: 0 }}><b style={{ fontSize: 22 }}>{v}</b></dd><dd className="muted" style={{ margin: 0, fontSize: 12 }}>{s}</dd></div>)}
          </dl>
          <p className="muted" style={{ margin: "10px 0" }}>Sales of goods, before fees, against the purchase cost of the exact lots that filled those orders.{p.margin.unknownItems > 0 ? ` ${p.margin.unknownItems} items are left out because their lot has no cost recorded.` : ""}{p.margin.estimatedShare > 0 ? ` ${p.margin.estimatedShare}% of the counted items use a demo cost estimate, not a real invoice.` : ""} Waste is not in this figure: see the Wastage page.</p>
          <div style={{ overflowX: "auto" }}><table className="t"><caption className="visually-hidden">Margin by product</caption><thead><tr><th scope="col">Product</th><th scope="col">Sold</th><th scope="col">Sales</th><th scope="col">Cost</th><th scope="col">Margin</th><th scope="col">Margin %</th></tr></thead>
            <tbody>{p.margin.rows.map((r) => <tr key={r.name}><th scope="row">{r.name}</th><td>{r.kg.toFixed(1)} kg</td><td>{formatRupees(r.salesPaise)}</td><td>{formatRupees(r.costPaise)}</td><td>{r.marginPaise < 0 ? <span className="tag-warn">{formatRupees(r.marginPaise)}</span> : formatRupees(r.marginPaise)}</td><td>{r.marginPct === null ? "–" : `${r.marginPct}%`}</td></tr>)}{p.margin.rows.length === 0 && <tr><td colSpan={6} className="muted">No sales with a recorded cost in this period.</td></tr>}</tbody></table></div>
        </>
      ) : p.tab === "payments" ? (
        <>
          <dl className="kpis" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", margin: 0 }}>
            {[["Paid online", formatRupees(p.ledger.summary.collectedPaise), "card, wallet and net banking"], ["Cash collected", formatRupees(p.ledger.summary.codCollectedPaise), "cash on delivery, delivered"], ["Cash still to collect", formatRupees(p.ledger.summary.codPendingPaise), `${p.ledger.summary.codPendingCount} orders not yet delivered`], ["Refunded", formatRupees(p.ledger.summary.refundedPaise), `${p.ledger.summary.refundedCount} cancelled orders`], ["Failed payments", String(p.ledger.summary.failedCount), "no order was created"]].map(([k, v, s]) => <div key={k} className="card kpi"><dt style={{ fontSize: 13, opacity: 0.75 }}>{k}</dt><dd style={{ margin: 0 }}><b style={{ fontSize: 22 }}>{v}</b></dd><dd className="muted" style={{ margin: 0, fontSize: 12 }}>{s}</dd></div>)}
          </dl>
          <section className="card pad" style={{ marginTop: 14 }} aria-labelledby="bm-h"><h2 id="bm-h" style={{ fontSize: 18 }}>By method</h2>
            <table className="t" style={{ marginTop: 8 }}><caption className="visually-hidden">Money received by payment method</caption><thead><tr><th scope="col">Method</th><th scope="col">Payments</th><th scope="col">Amount</th></tr></thead><tbody>{p.ledger.summary.byMethod.map((m) => <tr key={m.name}><th scope="row">{METHOD[m.name] ?? m.name}</th><td>{m.count}</td><td>{formatRupees(m.paise)}</td></tr>)}{p.ledger.summary.byMethod.length === 0 && <tr><td colSpan={3} className="muted">Nothing in this period.</td></tr>}</tbody></table>
          </section>
          <p style={{ margin: "14px 0 8px" }}><a className="btn out sm2" href={dl("payments")} download>Download the ledger (CSV)</a></p>
          <div style={{ overflowX: "auto" }}>
            <table className="t"><caption className="visually-hidden">Payments, newest first</caption>
              <thead><tr><th scope="col">Time</th><th scope="col">Order</th>{p.all && <th scope="col">Store</th>}<th scope="col">Customer</th><th scope="col">Method</th><th scope="col">Status</th><th scope="col">Amount</th><th scope="col">Reference</th></tr></thead>
              <tbody>{p.ledger.rows.map((r) => <tr key={r.paymentId}><td>{when(r.at)}</td><th scope="row"><Link href={`/admin/orders/${r.orderId}`}>#{r.orderId}</Link></th>{p.all && <td>{r.store.replace("FreshCatch - ", "")}</td>}<td>{r.customer}</td><td>{METHOD[r.method] ?? r.method}{r.last4 ? ` ••${r.last4}` : ""}{r.provider && r.method !== "CARD" ? ` · ${r.provider}` : ""}</td><td>{STATUS[r.status] ?? r.status}{r.orderStatus === "CANCELLED" ? " (cancelled)" : ""}</td><td>{formatRupees(r.amountPaise)}</td><td className="muted">{r.txnId ?? ""}</td></tr>)}</tbody>
            </table>
          </div>
          <ShowMore shown={p.limit} total={p.ledger.total} href={(n) => href({ limit: n })} noun="payments" step={25} />
        </>
      ) : (
        <>
          <dl className="kpis" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", margin: 0 }}>
            {[["Invoices", String(p.report.totals.orders), "orders delivered or in progress"], ["Taxable value", formatRupees(p.report.totals.taxablePaise), "before GST"], ["CGST", formatRupees(p.report.totals.cgstPaise), "central tax"], ["SGST", formatRupees(p.report.totals.sgstPaise), "state tax"], ["Total billed", formatRupees(p.report.totals.totalPaise), "what customers paid, GST included"]].map(([k, v, s]) => <div key={k} className="card kpi"><dt style={{ fontSize: 13, opacity: 0.75 }}>{k}</dt><dd style={{ margin: 0 }}><b style={{ fontSize: 22 }}>{v}</b></dd><dd className="muted" style={{ margin: 0, fontSize: 12 }}>{s}</dd></div>)}
          </dl>
          <p className="muted" style={{ margin: "10px 0" }}>Prices include GST. Fresh unpackaged fish and meat are at the rate set in Slots and settings (0% by default); delivery and cleaning fees at 18%. Cancelled orders are left out. The figures use the same calculation as each customer's invoice.</p>
          <p style={{ margin: "0 0 8px", display: "flex", gap: 10, flexWrap: "wrap" }}><a className="btn out sm2" href={dl("gst")} download>Download the GST summary (CSV)</a><a className="btn out sm2" href={dl("invoices")} download>Download the invoice register (CSV)</a></p>
          <div style={{ overflowX: "auto" }}>
            <table className="t"><caption className="visually-hidden">GST by HSN or SAC code</caption><thead><tr><th scope="col">HSN or SAC</th><th scope="col">What</th><th scope="col">Rate</th><th scope="col">Taxable</th><th scope="col">CGST</th><th scope="col">SGST</th><th scope="col">Total</th></tr></thead>
              <tbody>{p.report.byCode.map((c) => <tr key={`${c.code}-${c.ratePercent}`}><th scope="row">{c.code}</th><td>{c.description}</td><td>{c.ratePercent}%</td><td>{formatRupees(c.taxablePaise)}</td><td>{formatRupees(c.cgstPaise)}</td><td>{formatRupees(c.sgstPaise)}</td><td>{formatRupees(c.totalPaise)}</td></tr>)}
                <tr><th scope="row">Total</th><td /><td /><td><b>{formatRupees(p.report.totals.taxablePaise)}</b></td><td><b>{formatRupees(p.report.totals.cgstPaise)}</b></td><td><b>{formatRupees(p.report.totals.sgstPaise)}</b></td><td><b>{formatRupees(p.report.totals.totalPaise)}</b></td></tr></tbody></table>
          </div>
          <details style={{ marginTop: 14 }}><summary><b>Invoice register</b> ({p.report.invoices.length})</summary>
            <div style={{ overflowX: "auto" }}><table className="t" style={{ marginTop: 8 }}><caption className="visually-hidden">Invoice register</caption><thead><tr><th scope="col">Order</th><th scope="col">Day</th><th scope="col">Store</th><th scope="col">Customer</th><th scope="col">Taxable</th><th scope="col">CGST</th><th scope="col">SGST</th><th scope="col">Total</th></tr></thead>
              <tbody>{p.report.invoices.map((i) => <tr key={i.orderId}><th scope="row"><Link href={`/admin/orders/${i.orderId}`}>#{i.orderId}</Link></th><td>{day(i.date)}</td><td>{i.store.replace("FreshCatch - ", "")}</td><td>{i.customer}</td><td>{formatRupees(i.taxablePaise)}</td><td>{formatRupees(i.cgstPaise)}</td><td>{formatRupees(i.sgstPaise)}</td><td>{formatRupees(i.totalPaise)}</td></tr>)}</tbody></table></div>
          </details>
        </>
      )}
    </>
  );
}
