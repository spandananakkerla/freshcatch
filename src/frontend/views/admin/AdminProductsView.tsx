import Link from "next/link";
import { formatRupees } from "@/shared/format";
import { CATEGORY_LABELS, cutLabel } from "@/shared/labels";
import type { AdminProductRow } from "@/shared/types/admin";

export default function AdminProductsView({ products, saved }: { products: AdminProductRow[]; saved: boolean }) {
  return (
    <>
      <div className="ttl"><h1>Products</h1><p>Shared by every store. Changes show in the shop at once; placed orders keep the price they were sold at.</p></div>
      {saved && <p className="okbox" role="status">Saved.</p>}
      <div className="tools"><Link href="/admin/products/new" className="btn">Add a product</Link></div>
      <div className="card" style={{ overflowX: "auto" }}>
        <table className="t">
          <caption className="visually-hidden">Products</caption>
          <thead><tr><th scope="col">Product</th><th scope="col">Category</th><th scope="col">Cuts and price per kg</th><th scope="col">Status</th><th scope="col"><span className="visually-hidden">Edit</span></th></tr></thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id}>
                <th scope="row" style={{ textTransform: "none", letterSpacing: 0, fontSize: 15, color: "var(--ink)" }}>{p.name}<br /><span className="muted" style={{ fontWeight: 400 }}>/{p.slug}</span></th>
                <td>{CATEGORY_LABELS[p.category]}</td>
                <td>{p.cuts.map((c) => <div key={c.id} style={c.active ? undefined : { opacity: 0.55, textDecoration: "line-through" }}>{cutLabel(p.category, c.cut)}: {formatRupees(c.pricePerKgPaise)}</div>)}</td>
                <td><span className={`pill ${p.active ? "ok" : "bad"}`}><i />{p.active ? "Shown" : "Hidden"}</span></td>
                <td><Link href={`/admin/products/${p.id}`} className="lk">Edit ›</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
