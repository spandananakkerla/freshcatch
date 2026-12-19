import ReorderTable from "@/frontend/components/admin/ReorderTable";
import type { ReorderRow } from "@/shared/types/procurement";

export default function AdminReorderView({ rows, suppliers, storeName }: { rows: ReorderRow[]; suppliers: Array<{ id: number; name: string }>; storeName: string }) {
  const n = rows.filter((r) => r.suggestedG > 0).length;
  return (
    <>
      <div className="ttl"><h1>Reorder</h1><p>{storeName} · what to buy for tomorrow. For each product: tomorrow's demand is the larger of the daily average of the last 14 days and what is already booked for tomorrow, plus 15% for a busy day, plus what usually goes to waste (up to 30%), minus what is already on order. Fresh stock does not carry over, so there is no stock to subtract. Weights are as received. These are suggestions: change any weight before you order.</p></div>
      {rows.length === 0 ? <p className="card" style={{ padding: 18 }}>There are no products.</p> : (
        <>
          <p role="status" style={{ margin: "0 0 10px" }}><b>{n}</b> {n === 1 ? "product needs" : "products need"} ordering.</p>
          <ReorderTable rows={rows} suppliers={suppliers} />
        </>
      )}
    </>
  );
}
