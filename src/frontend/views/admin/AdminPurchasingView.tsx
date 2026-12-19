import Link from "next/link";
import PoActions from "@/frontend/components/admin/PoActions";
import PurchaseOrderForm from "@/frontend/components/admin/PurchaseOrderForm";
import ShowMore from "@/frontend/components/ui/ShowMore";
import { formatRupees, formatWeight } from "@/shared/format";
import { PO_LABEL, type PoStatus } from "@/shared/rules/purchasing";
import type { PoRow } from "@/shared/types/purchasing";

const day = (d: Date) => new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short" }).format(d);

export default function AdminPurchasingView({ rows, total, limit, suppliers, products, storeName, showCost }: { rows: PoRow[]; total: number; limit: number; suppliers: Array<{ id: number; name: string }>; products: Array<{ id: number; name: string }>; storeName: string; showCost: boolean }) {
  return (
    <>
      <div className="ttl"><h1>Purchase orders</h1><p>{storeName} · what is ordered from each supplier, at which agreed price, and how much has arrived. When goods arrive, record them on the Receiving page against the order. Weights are as received, before trimming.</p></div>
      <PurchaseOrderForm suppliers={suppliers} products={products} />
      <h2 style={{ fontSize: 18, margin: "0 0 10px" }}>Orders ({total})</h2>
      {rows.length === 0 && <p className="card" style={{ padding: 18 }}>No purchase order yet.</p>}
      {rows.map((o) => {
        const started = o.lines.some((l) => l.receivedG > 0);
        return (
          <article key={o.id} className="card pad" style={{ marginBottom: 12 }} aria-label={`Purchase order ${o.id}`}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
              <p><b>Order #{o.id}</b> · {o.supplier} <span className="muted">· placed {day(o.createdAt)}{o.expectedOn ? ` · expected ${day(o.expectedOn)}` : ""}{o.note ? ` · ${o.note}` : ""}</span></p>
              <span className={o.status === "RECEIVED" ? "chip on" : "chip"} style={{ pointerEvents: "none" }}>{PO_LABEL[o.status as PoStatus] ?? o.status}</span>
            </div>
            <div style={{ overflowX: "auto" }}><table className="t"><caption className="visually-hidden">Lines of order {o.id}</caption><thead><tr><th scope="col">Product</th><th scope="col">Ordered</th><th scope="col">Arrived</th><th scope="col">Still due</th>{showCost && <th scope="col">Agreed price per kg</th>}</tr></thead>
              <tbody>{o.lines.map((l) => <tr key={l.id}><th scope="row">{l.product}</th><td>{formatWeight(l.orderedG)}</td><td>{formatWeight(l.receivedG)}</td><td>{l.receivedG >= l.orderedG ? "–" : formatWeight(l.orderedG - l.receivedG)}</td>{showCost && <td>{l.agreedCostPerKgPaise === null ? "–" : formatRupees(l.agreedCostPerKgPaise)}</td>}</tr>)}</tbody></table></div>
            <p style={{ margin: "8px 0 0", display: "flex", gap: 14, flexWrap: "wrap", alignItems: "center" }}>
              {showCost && o.receivedValuePaise !== null && <span>Received so far at the agreed price: <b>{formatRupees(o.receivedValuePaise)}</b></span>}
              {o.invoices.length > 0 ? <span>Invoices: {o.invoices.map((i) => <Link key={i.id} href="/admin/payables" className="lk" style={{ marginRight: 8 }}>{i.number}</Link>)}</span> : <span className="muted">No invoice recorded yet</span>}
              <PoActions id={o.id} status={o.status} started={started} />
            </p>
          </article>
        );
      })}
      <ShowMore shown={limit} total={total} href={(n) => `/admin/purchasing?limit=${n}`} noun="orders" step={10} />
    </>
  );
}
