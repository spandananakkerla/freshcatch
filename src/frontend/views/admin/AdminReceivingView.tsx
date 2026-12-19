import ReceivingForm from "@/frontend/components/admin/ReceivingForm";
import ShowMore from "@/frontend/components/ui/ShowMore";
import { formatRupees, formatWeight } from "@/shared/format";
import { QUALITY_LABEL, type Quality } from "@/shared/rules/receiving";
import type { ReceiptRow, ReceivingOptions } from "@/shared/types/suppliers";

const when = (d: Date) => new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true }).format(d);

export default function AdminReceivingView({ options, rows, total, limit, storeName, showCost }: { options: ReceivingOptions; rows: ReceiptRow[]; total: number; limit: number; storeName: string; showCost: boolean }) {
  return (
    <>
      <div className="ttl"><h1>Receiving</h1><p>{storeName} · record each delivery as it arrives: weigh it, take its temperature, accept or reject. What is accepted becomes today's stock lot, with its supplier and cost; a rejected delivery is still kept on record. Weights are as received, before trimming.</p></div>
      <ReceivingForm options={options} />
      <h2 style={{ fontSize: 18, margin: "20px 0 10px" }}>Recent deliveries ({total})</h2>
      {rows.length === 0 ? <p className="card" style={{ padding: 18 }}>No delivery recorded yet.</p> : (
        <div style={{ overflowX: "auto" }}>
          <table className="t"><caption className="visually-hidden">Recent deliveries, newest first</caption>
            <thead><tr><th scope="col">Time</th><th scope="col">Supplier</th><th scope="col">Product</th><th scope="col">Arrived</th><th scope="col">Accepted</th><th scope="col">Rejected</th><th scope="col">Temp</th><th scope="col">Check</th>{showCost && <th scope="col">Cost per kg</th>}<th scope="col">Lot</th></tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.id}><td>{when(r.at)}</td><td>{r.supplier ?? <span className="muted">none</span>}</td><th scope="row">{r.product}</th><td>{formatWeight(r.weighedG)}</td><td>{formatWeight(r.acceptedG)}</td><td>{r.rejectedG > 0 ? <span className="tag-warn" title={r.rejectReason ?? ""}>{formatWeight(r.rejectedG)}</span> : "–"}</td><td>{r.tempC === null ? "–" : `${r.tempC} °C`}</td><td title={r.note ?? r.rejectReason ?? ""}>{QUALITY_LABEL[r.quality as Quality] ?? r.quality}</td>{showCost && <td>{r.costPerKgPaise === null ? "–" : formatRupees(r.costPerKgPaise)}</td>}<td className="muted">{r.lotCode ?? "none"}</td></tr>
            ))}</tbody>
          </table>
        </div>
      )}
      <ShowMore shown={limit} total={total} href={(n) => `/admin/receiving?limit=${n}`} noun="deliveries" step={15} />
    </>
  );
}
