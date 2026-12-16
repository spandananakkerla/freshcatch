import Link from "next/link";
import ProductTop from "@/frontend/components/product/ProductTop";
import ProductIcon from "@/frontend/components/ui/ProductIcon";
import StockBadge from "@/frontend/components/ui/StockBadge";
import { formatRupees } from "@/shared/format";
import { CATEGORY_LABELS, TAG_LABELS, cutLabel } from "@/shared/labels";
import { grossForNetG } from "@/shared/rules/weights";
import ProductReviews from "@/frontend/views/ProductReviews";
import Stars from "@/frontend/components/ui/Stars";
import type { ProductView } from "@/shared/types/catalogue";
import type { CutRecipes } from "@/shared/rules/recipes";
import type { ProductReviews as ReviewsData } from "@/shared/types/reviews";

interface Props { product: ProductView; storeName: string | null; loggedIn: boolean; cleaningFeePaise: number; reviews: ReviewsData; recipes: Record<number, CutRecipes>; aiRecipes: boolean }

export default function ProductDetailView({ product, storeName, loggedIn, cleaningFeePaise, reviews, recipes, aiRecipes }: Props) {
  return (
    <div className="in page">
      <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link> › <Link href="/products">Products</Link> › <Link href={`/products?category=${product.category}`}>{CATEGORY_LABELS[product.category]}</Link> › <span aria-current="page">{product.name}</span></nav>

      <ProductTop slug={product.slug} category={product.category} name={product.name} imageAlt={product.imageAlt} images={product.images} cuts={product.cuts} stockState={product.stockState} loggedIn={loggedIn} cleaningFeePaise={cleaningFeePaise} recipes={recipes} aiRecipes={aiRecipes}>
            <p className="upd">{CATEGORY_LABELS[product.category]}</p>
            <h1 style={{ fontSize: 38 }}>{product.name}</h1>
            <p className="muted" style={{ margin: "8px 0", fontSize: 17 }}>{product.description}</p>
            {reviews.ratings.count > 0 && <p style={{ margin: "4px 0" }}><a href="#rev-h" style={{ textDecoration: "none", color: "inherit" }}><Stars value={reviews.ratings.average} /> <b>{reviews.ratings.average.toFixed(1)}</b> <span className="muted">({reviews.ratings.count} {reviews.ratings.count === 1 ? "review" : "reviews"})</span></a></p>}
            <p><StockBadge state={product.stockState} /> {storeName && <span className="muted">at {storeName}</span>}</p>
            {product.tags.length > 0 && (
              <ul aria-label="Good for">
                {product.tags.map((t) => <li key={t} className="tag2">{TAG_LABELS[t]}</li>)}
              </ul>
            )}
      </ProductTop>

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

      <ProductReviews slug={product.slug} data={reviews} />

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
