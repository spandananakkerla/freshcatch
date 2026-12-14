import Link from "next/link";
import BoardRow, { BoardHead } from "@/frontend/components/ui/BoardRow";
import LocationRequired from "@/frontend/components/layout/LocationRequired";
import { CATEGORY_LABELS, TAG_LABELS, cutLabel, type CategoryKey, type CutKey, type TagKey } from "@/shared/labels";
import type { ProductView } from "@/shared/types/catalogue";

export const CUT_FILTER_OPTIONS: CutKey[] = ["WHOLE", "CURRY_CUT", "BONELESS", "WHOLE_SKIN_OFF"];

export interface ProductFilterState {
  q?: string;
  category?: CategoryKey;
  tag?: TagKey;
  cut?: CutKey;
  inStockOnly: boolean;
  maxPrice?: number;
  sort: "name" | "price-asc" | "price-desc" | "landed";
}

interface Props { storeName: string | null; products: ProductView[]; filters: ProductFilterState }

export default function ProductsView({ storeName, products, filters }: Props) {
  const { q, category, tag, cut, inStockOnly, maxPrice, sort } = filters;
  const filtered = !!(q || category || tag || cut || inStockOnly || maxPrice);
  const chipHref = (c: string | undefined) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (tag) p.set("tag", tag);
    if (c) p.set("category", c);
    const s = p.toString();
    return s ? `/products?${s}` : "/products";
  };
  const crumbs = <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link> › <span aria-current="page">Products</span></nav>;

  if (!storeName) {
    return (
      <div className="in page">
        {crumbs}
        <LocationRequired headingLevel={1} title="Fresh fish, chicken, mutton and prawns" text="Stock, slots and prices are specific to your area. Set your location to see what is available today." />
      </div>
    );
  }

  return (
    <div className="in page">
      {crumbs}
      <div className="ttl">
        <h1>Fresh today at {storeName}</h1>
        <p>Prices are per kg. Choose your cut and pack size on each product page.</p>
      </div>

      <form method="get" action="/products" role="search" aria-label="Filter products" style={{ marginTop: 16 }}>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <label htmlFor="q" className="visually-hidden">Search products</label>
          <input id="q" name="q" type="search" defaultValue={q ?? ""} placeholder="Search chicken, rohu, prawns..." style={{ flex: "1 1 260px", maxWidth: 440 }} />
          {category && <input type="hidden" name="category" value={category} />}
          <button type="submit" className="btn">Search</button>
        </div>
        <ul className="chips" aria-label="Category">
          <li><Link className={`chip${!category ? " on" : ""}`} href={chipHref(undefined)} aria-current={!category ? "true" : undefined}>All</Link></li>
          {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
            <li key={k}><Link className={`chip${category === k ? " on" : ""}`} href={chipHref(k)} aria-current={category === k ? "true" : undefined}>{v}</Link></li>
          ))}
        </ul>
        <details open={!!(tag || cut || maxPrice || inStockOnly || sort !== "name")} className="card pad" style={{ marginBottom: 18 }}>
          <summary style={{ fontWeight: 700, cursor: "pointer" }}>More filters and sorting</summary>
          <div className="form2" style={{ marginTop: 14 }}>
            <div className="field"><label htmlFor="tag">Occasion</label>
              <select id="tag" name="tag" defaultValue={tag ?? ""}><option value="">Any</option>{Object.entries(TAG_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
            <div className="field"><label htmlFor="cut">Cut</label>
              <select id="cut" name="cut" defaultValue={cut ?? ""}><option value="">Any</option>{CUT_FILTER_OPTIONS.map((c) => <option key={c} value={c}>{cutLabel("CHICKEN", c)}</option>)}</select></div>
            <div className="field"><label htmlFor="max">Max price per kg (₹)</label>
              <input id="max" name="max" type="number" min={1} step={10} defaultValue={maxPrice ?? ""} inputMode="numeric" /></div>
            <div className="field"><label htmlFor="sort">Sort by</label>
              <select id="sort" name="sort" defaultValue={sort}>
                <option value="name">Name</option><option value="price-asc">Price, low to high</option><option value="price-desc">Price, high to low</option><option value="landed">Landed earliest</option>
              </select></div>
            <label className="fx" style={{ fontWeight: 600 }}><input className="ck2" type="checkbox" name="instock" value="1" defaultChecked={inStockOnly} /> In stock only</label>
            <div className="fx"><button type="submit" className="btn">Apply</button>{filtered && <Link href="/products" className="btn out">Clear</Link>}</div>
          </div>
        </details>
      </form>

      <h2 aria-live="polite" style={{ fontSize: 22, marginBottom: 10 }}>{products.length} {products.length === 1 ? "product" : "products"}{filtered ? " match your filters" : ""}</h2>
      {products.length === 0 ? (
        <p className="status">No products match. Try clearing a filter or searching for something else.</p>
      ) : (
        <div className="card" style={{ overflow: "hidden" }}>
          <BoardHead />
          <ul>{products.map((p) => <BoardRow key={p.id} p={p} />)}</ul>
        </div>
      )}
    </div>
  );
}
