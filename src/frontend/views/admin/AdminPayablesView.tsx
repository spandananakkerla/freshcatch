import Link from "next/link";
import { InvoiceAdd, InvoicePay } from "@/frontend/components/admin/InvoiceForms";
import ShowMore from "@/frontend/components/ui/ShowMore";
import { formatRupees } from "@/shared/format";
import { INVOICE_LABEL, type InvoiceState } from "@/shared/rules/purchasing";
import type { InvoiceRow, PayablesSummary } from "@/shared/types/purchasing";

const day = (d: Date) => new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "2-digit" }).format(d);

export default function AdminPayablesView({ rows, total, summary, filter, limit, suppliers, pos, storeName }: { rows: InvoiceRow[]; total: number; summary: PayablesSummary; filter: "all" | "open"; limit: number; suppliers: Array<{ id: number; name: string; paymentTermsDays: number }>; pos: Array<{ id: number; supplierId: number; status: string }>; storeName: string }) {
  const href = (f: string, n = 0) => `/admin/payables?${new URLSearchParams({ ...(f === "open" ? { show: "open" } : {}), ...(n ? { limit: String(n) } : {}) })}`;
  const cards: Array<[string, string, string]> = [["Owed to suppliers", formatRupees(summary.owedPaise), `${summary.owedCount} unpaid invoices`], ["Overdue", formatRupees(summary.overduePaise), `${summary.overdueCount} invoices past their due date`], ["Due within 7 days", formatRupees(summary.dueSoonPaise), `${summary.dueSoonCount} invoices`], ["Paid this month", formatRupees(summary.paidThisMonthPaise), "marked paid"], ["GST in invoices (input tax)", formatRupees(summary.inputGstPaise), "unpaid and this month's"]];
  return (
    <>
      <div className="ttl"><h1>Supplier invoices</h1><p>{storeName} · what the shop owes its suppliers. Record each invoice, and the page compares it with what was received on its purchase order. Marking an invoice paid is a record only: no money moves.</p></div>
      <dl className="kpis" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", margin: "0 0 14px" }}>
        {cards.map(([k, v, s]) => <div key={k} className="card kpi"><dt style={{ fontSize: 13, opacity: 0.75 }}>{k}</dt><dd style={{ margin: 0 }}><b style={{ fontSize: 22 }}>{v}</b></dd><dd className="muted" style={{ margin: 0, fontSize: 12 }}>{s}</dd></div>)}
      </dl>
      <InvoiceAdd suppliers={suppliers} pos={pos} />
      <ul className="chips" aria-label="Filter" style={{ display: "flex", gap: 8, listStyle: "none", padding: 0, margin: "0 0 12px" }}>
        <li><Link href={href("all")} className={filter === "all" ? "chip on" : "chip"} aria-current={filter === "all" ? "true" : undefined}>All</Link></li>
        <li><Link href={href("open")} className={filter === "open" ? "chip on" : "chip"} aria-current={filter === "open" ? "true" : undefined}>Unpaid</Link></li>
      </ul>
      {rows.length === 0 ? <p className="card" style={{ padding: 18 }}>{filter === "open" ? "Nothing is owed." : "No invoice recorded yet."}</p> : (
        <div style={{ overflowX: "auto" }}>
          <table className="t"><caption className="visually-hidden">Supplier invoices</caption>
            <thead><tr><th scope="col">Supplier</th><th scope="col">Invoice</th><th scope="col">Date</th><th scope="col">Due</th><th scope="col">Amount</th><th scope="col">Against the order</th><th scope="col">Status</th><th scope="col"><span className="visually-hidden">Action</span></th></tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.id}>
                <td>{r.supplier}</td><th scope="row">{r.number}</th><td>{day(r.invoiceDate)}</td><td>{day(r.dueOn)}</td><td>{formatRupees(r.amountPaise)}</td>
                <td>{r.poId === null ? <span className="muted">no order</span> : r.expectedPaise === null || r.differencePaise === null ? <span className="muted">order #{r.poId}, nothing received yet</span> : r.flagged ? <span className="tag-warn" title={`Received at the agreed price: ${formatRupees(r.expectedPaise)}`}>order #{r.poId}: {r.differencePaise > 0 ? "+" : ""}{formatRupees(r.differencePaise)} off</span> : <span>order #{r.poId}: matches</span>}</td>
                <td>{r.state === "OVERDUE" ? <span className="tag-warn">{INVOICE_LABEL.OVERDUE}</span> : INVOICE_LABEL[r.state as InvoiceState]}{r.paidOn ? ` ${day(r.paidOn)}${r.paidRef ? ` · ${r.paidRef}` : ""}` : ""}</td>
                <td>{r.paidOn ? null : <InvoicePay id={r.id} />}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      <ShowMore shown={limit} total={total} href={(n) => href(filter, n)} noun="invoices" step={15} />
    </>
  );
}
