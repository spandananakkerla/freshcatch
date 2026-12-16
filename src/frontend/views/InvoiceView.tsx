import Link from "next/link";
import PrintButton from "@/frontend/components/orders/PrintButton";
import { formatRupees, formatWeight } from "@/shared/format";
import { PAYMENT_LABEL, PROVIDER_LABEL } from "@/shared/order-labels";
import { formatPhone } from "@/shared/rules/phone";
import { STORE_TIME_ZONE } from "@/shared/rules/time";
import type { OrderDetail } from "@/shared/types/orders";

const dateTime = (d: Date) => new Intl.DateTimeFormat("en-IN", { timeZone: STORE_TIME_ZONE, day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true }).format(d);
const day = (d: Date) => new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d);

/** A printable tax invoice (D-102, D-110). All prices include GST; the table shows how much of each line is tax. */
export default function InvoiceView({ order, customerName }: { order: OrderDetail; customerName: string }) {
  const pay = order.payment;
  const number = `FC-${order.createdAt.getUTCFullYear()}-${String(order.id).padStart(5, "0")}`;
  const { lines, totals } = order.gst;
  const nItems = order.items.length;

  if (order.status === "CANCELLED") {
    return (
      <div className="in page">
        <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link> › <Link href="/orders">Orders</Link> › <Link href={`/orders/${order.id}`}>#{order.id}</Link> › <span aria-current="page">Invoice</span></nav>
        <div className="ttl"><h1>No invoice</h1><p>Order #{order.id} was cancelled, so no invoice is issued for it.</p></div>
        <p style={{ marginTop: 16 }}><Link href={`/orders/${order.id}`} className="btn out">Back to the order</Link></p>
      </div>
    );
  }

  return (
    <div className="in page">
      <nav className="crumbs no-print" aria-label="Breadcrumb"><Link href="/">Home</Link> › <Link href="/orders">Orders</Link> › <Link href={`/orders/${order.id}`}>#{order.id}</Link> › <span aria-current="page">Invoice</span></nav>
      <div className="tools no-print" style={{ marginBottom: 14 }}>
        <PrintButton />
        <Link href={`/orders/${order.id}`} className="btn out">Back to the order</Link>
      </div>

      <article className="invoice card" aria-labelledby="inv-h">
        <header className="inv-head">
          <div>
            <h1 id="inv-h">Tax invoice</h1>
            <p className="muted">Invoice no. {number}</p>
          </div>
          <div className="inv-seller">
            <b>FreshCatch</b>
            <span>{order.storeName}</span>
            <span>GSTIN: {order.gstin ?? "to be added"}</span>
          </div>
        </header>

        <div className="inv-parties">
          <section aria-labelledby="inv-bill">
            <h2 id="inv-bill">Billed to</h2>
            <p><b>{customerName}</b></p>
            {order.address.phone && <p>Phone {formatPhone(order.address.phone)}</p>}
          </section>
          <section aria-labelledby="inv-del">
            <h2 id="inv-del">Delivered to</h2>
            <p>{[order.address.line1, order.address.area, order.address.city, order.address.pincode].filter(Boolean).join(", ")}</p>
            <p>{day(order.slotDate)}, {order.slotLabel}</p>
          </section>
          <section aria-labelledby="inv-ord">
            <h2 id="inv-ord">Order</h2>
            <p>Order #{order.id}</p>
            <p>Placed {dateTime(order.createdAt)}</p>
          </section>
        </div>

        <div className="inv-scroll">
          <table className="inv-table">
            <caption className="visually-hidden">Items and tax on this invoice. Amounts include GST.</caption>
            <thead>
              <tr><th scope="col">Description</th><th scope="col">HSN / SAC</th><th scope="col" className="num">Taxable value</th><th scope="col" className="num">GST rate</th><th scope="col" className="num">CGST</th><th scope="col" className="num">SGST</th><th scope="col" className="num">Amount</th></tr>
            </thead>
            <tbody>
              {lines.map((l, i) => {
                const g = i < nItems ? order.items[i] : null;
                return (
                  <tr key={i}>
                    <th scope="row">{g ? <>{g.name}<small>{g.cutName}, {formatWeight(g.netG)} × {g.packs}</small></> : l.description}</th>
                    <td>{l.code}</td>
                    <td className="num">{formatRupees(l.taxablePaise)}</td>
                    <td className="num">{l.ratePercent}%</td>
                    <td className="num">{formatRupees(l.cgstPaise)}</td>
                    <td className="num">{formatRupees(l.sgstPaise)}</td>
                    <td className="num">{formatRupees(l.amountPaise)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <dl className="inv-total">
          <div><dt>Taxable value</dt><dd>{formatRupees(totals.taxablePaise)}</dd></div>
          <div><dt>CGST</dt><dd>{formatRupees(totals.cgstPaise)}</dd></div>
          <div><dt>SGST</dt><dd>{formatRupees(totals.sgstPaise)}</dd></div>
          <div className="grand"><dt>Total (inclusive of GST)</dt><dd>{formatRupees(totals.totalPaise)}</dd></div>
        </dl>

        {pay && (
          <p className="muted" style={{ marginTop: 14 }}>
            Payment: {PAYMENT_LABEL[pay.method] ?? pay.method}{pay.provider && pay.method !== "CARD" && pay.method !== "COD" ? ` (${PROVIDER_LABEL[pay.provider] ?? pay.provider})` : ""}{pay.last4 ? ` ending ${pay.last4}` : ""}
            {` · ${pay.status === "SUCCESS" ? "paid" : pay.status === "PENDING" && pay.method === "COD" ? "to be paid on delivery" : pay.status === "COLLECTED" ? "cash collected" : pay.status === "REFUNDED" ? "refunded" : pay.status.toLowerCase()}`}
          </p>
        )}
        <p className="hint" style={{ marginTop: 10 }}>All prices include GST. Prices are for the net weight you receive. This is a computer-generated invoice. Thank you for ordering from FreshCatch.</p>
      </article>
    </div>
  );
}
