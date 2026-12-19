import SupplierForm from "@/frontend/components/admin/SupplierForm";
import { formatWeight } from "@/shared/format";
import type { SupplierRow } from "@/shared/types/suppliers";

const day = (d: Date | null) => (d ? new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short" }).format(d) : "–");

export default function AdminSuppliersView({ suppliers }: { suppliers: SupplierRow[] }) {
  return (
    <>
      <div className="ttl"><h1>Suppliers</h1><p>Who the stock is bought from. The delivery figures come from the Receiving page: how many deliveries, how much was rejected, and the average temperature on arrival. A supplier is switched off, never deleted, so old deliveries keep their name.</p></div>
      <section className="card pad" aria-labelledby="sup-add" style={{ marginBottom: 18 }}><h2 id="sup-add" style={{ fontSize: 18, marginBottom: 10 }}>Add a supplier</h2><SupplierForm /></section>
      <h2 style={{ fontSize: 18, margin: "0 0 10px" }}>All suppliers ({suppliers.length})</h2>
      {suppliers.length === 0 && <p className="card" style={{ padding: 18 }}>No supplier yet. Add the first one above.</p>}
      {suppliers.map((s) => (
        <details key={s.id} className="card pad" style={{ marginBottom: 10, opacity: s.active ? 1 : 0.75 }}>
          <summary style={{ cursor: "pointer" }}><b>{s.name}</b>{!s.active && <span className="tag-warn"> switched off</span>}<span className="muted"> · {s.city ?? "city not set"} · {s.supplies ?? "supplies not set"} · {s.deliveries} {s.deliveries === 1 ? "delivery" : "deliveries"}{s.weighedG > 0 ? ` · ${Math.round((s.rejectedG / s.weighedG) * 1000) / 10}% rejected` : ""}{s.avgTempC !== null ? ` · ${s.avgTempC.toFixed(1)} °C on arrival` : ""}</span></summary>
          <p className="muted" style={{ margin: "8px 0" }}>Last delivery {day(s.lastAt)} · {formatWeight(s.weighedG)} received in all · {formatWeight(s.rejectedG)} rejected · payment due {s.paymentTermsDays} days after the invoice</p>
          <SupplierForm s={s} />
        </details>
      ))}
    </>
  );
}
