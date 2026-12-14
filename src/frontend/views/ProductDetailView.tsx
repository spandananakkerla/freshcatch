import Link from "next/link";
import PurchasePanel from "@/frontend/components/product/PurchasePanel";
import ProductIcon from "@/frontend/components/ui/ProductIcon";
import ProductImage from "@/frontend/components/ui/ProductImage";
import StockBadge from "@/frontend/components/ui/StockBadge";
import { formatRupees } from "@/shared/format";
import { CATEGORY_LABELS, TAG_LABELS, cutLabel } from "@/shared/labels";
import { grossForNetG } from "@/shared/rules/weights";
import type { ProductView } from "@/shared/types/catalogue";

interface Props { product: ProductView; storeName: string | null; loggedIn: boolean; cleaningFeePaise: number }

export default function ProductDetailView({ product, storeName, loggedIn, cleaningFeePaise }: Props) {
  return (
    <div className="in page">
      <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link> › <Link href="/products">Products</Link> › <Link href={`/products?category=${product.category}`}>{CATEGORY_LABELS[product.category]}</Link> › <span aria-current="page">{product.name}</span></nav>

      <div className="pgrid2">
        <div>
          <div className="card" style={{ position: "relative", height: 340, overflow: "hidden", background: "var(--tile)" }}>
            <ProductImage category={product.category} name={product.name} imageUrl={product.imageUrl} imageAlt={product.imageAlt} size={150} priority />
          </div>
          <div style={{ marginTop: 18 }}>
            <p className="upd">{CATEGORY_LABELS[product.category]}</p>
            <h1 style={{ fontSize: 38 }}>{product.name}</h1>
            <p className="muted" style={{ margin: "8px 0", fontSize: 17 }}>{product.description}</p>
            <p><StockBadge state={product.stockState} /> {storeName && <span className="muted">at {storeName}</span>}</p>
            {product.tags.length > 0 && (
              <ul aria-label="Good for">
                {product.tags.map((t) => <li key={t} className="tag2">{TAG_LABELS[t]}</li>)}
              </ul>
            )}
          </div>
        </div>
        <PurchasePanel category={product.category} slug={product.slug} cuts={product.cuts} stockState={product.stockState} loggedIn={loggedIn} cleaningFeePaise={cleaningFeePaise} />
      </div>

      <section className="sec">
        <h2>Weight guide: gross and net</h2>
        <p className="muted" style={{ marginBottom: 12 }}>
          Gross weight is what we start with before cleaning and cutting. Net weight is what you receive. You choose the net weight, and the
          price is for the net weight.
        </p>
        <div className="card" style={{ overflowX: "auto" }}>
          <table className="t">
            <caption>Yield and servings by cut (for 500 g net)</caption>
            <thead>
              <tr>
                <th scope="col">Cut</th>
                <th scope="col">Price per kg</th>
                <th scope="col">Yield</th>
                <th scope="col">Gross we use</th>
                <th scope="col">Serves</th>
              </tr>
            </thead>
            <tbody>
              {product.cuts.map((c) => (
                <tr key={c.id}>
                  <th scope="row">{cutLabel(product.category, c.cut)}</th>
                  <td>{formatRupees(c.pricePerKgPaise)}</td>
                  <td>{c.yieldPercent}%</td>
                  <td>{grossForNetG(500, c.yieldPercent)} g</td>
                  <td>{c.servesMin}–{c.servesMax}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="sec">
        <h2>Why you can trust it</h2>
        <ul className="trust four">
          <li><ProductIcon kind="chicken" size={26} /> Cut after you order</li>
          <li><ProductIcon kind="fish" size={26} /> Chilled at 0–4 °C</li>
          <li><ProductIcon kind="mutton" size={26} /> Never frozen</li>
          <li><ProductIcon kind="prawn" size={26} /> Weighed and shown on your order</li>
        </ul>
      </section>
    </div>
  );
}
