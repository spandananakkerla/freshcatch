"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import BoardRow, { BoardHead } from "@/frontend/components/ui/BoardRow";
import AutoRefresh from "@/frontend/components/orders/AutoRefresh";
import { TAG_LABELS, cutLabel, type CategoryKey, type CutKey, type TagKey } from "@/shared/labels";
import { CUT_FILTER_OPTIONS, filterProducts, filtersFromParams, isFiltered, paramsFromFilters, type ProductFilterState, type SortKey } from "@/shared/rules/product-filter";
import type { ProductView } from "@/shared/types/catalogue";

/**
 * The product list with its filters. The whole list arrives once; searching, the category chips, the other filters and
 * sorting all happen here in the browser, so they answer at once (D-099). The web address follows the filters so a
 * filtered view can be shared or reloaded; stock numbers are refreshed from the server about once a minute.
 */
export default function ProductBrowser({ products, initial, categories }: { products: ProductView[]; initial: ProductFilterState; categories: Array<{ key: string; label: string }> }) {
  const [f, setF] = useState<ProductFilterState>(initial);
  const shown = useMemo(() => filterProducts(products, f), [products, f]);

  // Back and Forward step through the filters that were pushed to the address bar.
  useEffect(() => {
    const onPop = () => setF(filtersFromParams(new URLSearchParams(window.location.search)));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  function change(patch: Partial<ProductFilterState>, mode: "push" | "replace" = "push") {
    const next = { ...f, ...patch };
    setF(next);
    const qs = paramsFromFilters(next);
    const url = qs ? `/products?${qs}` : "/products";
    if (mode === "push") window.history.pushState(null, "", url);
    else window.history.replaceState(null, "", url);
  }

  const chipHref = (c?: CategoryKey) => {
    const qs = paramsFromFilters({ ...f, category: c });
    return qs ? `/products?${qs}` : "/products";
  };
  const filtered = isFiltered(f);

  return (
    <>
      <AutoRefresh everySeconds={60} />
      <form role="search" aria-label="Filter products" style={{ marginTop: 16 }} action="/products" method="get" onSubmit={(e) => e.preventDefault()}>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <label htmlFor="q" className="visually-hidden">Search products</label>
          <input id="q" name="q" type="search" value={f.q ?? ""} onChange={(e) => change({ q: e.target.value || undefined }, "replace")} placeholder="Search chicken, rohu, prawns..." style={{ flex: "1 1 260px", maxWidth: 440 }} />
          {f.category && <input type="hidden" name="category" value={f.category} />}
          <noscript><button type="submit" className="btn">Search</button></noscript>
        </div>
        <ul className="chips" aria-label="Category">
          <li><Link className={`chip${!f.category ? " on" : ""}`} href={chipHref(undefined)} aria-current={!f.category ? "true" : undefined} onClick={(e) => { e.preventDefault(); change({ category: undefined }); }}>All</Link></li>
          {categories.map(({ key: k, label: v }) => (
            <li key={k}><Link className={`chip${f.category === k ? " on" : ""}`} href={chipHref(k)} aria-current={f.category === k ? "true" : undefined} onClick={(e) => { e.preventDefault(); change({ category: k }); }}>{v}</Link></li>
          ))}
        </ul>
        <details open={!!(f.tag || f.cut || f.maxPrice || f.inStockOnly || f.sort !== "name")} className="card pad" style={{ marginBottom: 18 }}>
          <summary style={{ fontWeight: 700, cursor: "pointer" }}>More filters and sorting</summary>
          <div className="form2" style={{ marginTop: 14 }}>
            <div className="field"><label htmlFor="tag">Occasion</label>
              <select id="tag" name="tag" value={f.tag ?? ""} onChange={(e) => change({ tag: (e.target.value || undefined) as TagKey | undefined })}><option value="">Any</option>{Object.entries(TAG_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
            <div className="field"><label htmlFor="cut">Cut</label>
              <select id="cut" name="cut" value={f.cut ?? ""} onChange={(e) => change({ cut: (e.target.value || undefined) as CutKey | undefined })}><option value="">Any</option>{CUT_FILTER_OPTIONS.map((c) => <option key={c} value={c}>{cutLabel("CHICKEN", c)}</option>)}</select></div>
            <div className="field"><label htmlFor="max">Max price per kg (₹)</label>
              <input id="max" name="max" type="number" min={1} step={10} value={f.maxPrice ?? ""} onChange={(e) => change({ maxPrice: Number(e.target.value) > 0 ? Number(e.target.value) : undefined }, "replace")} inputMode="numeric" /></div>
            <div className="field"><label htmlFor="sort">Sort by</label>
              <select id="sort" name="sort" value={f.sort} onChange={(e) => change({ sort: e.target.value as SortKey })}>
                <option value="name">Name</option><option value="price-asc">Price, low to high</option><option value="price-desc">Price, high to low</option><option value="landed">Landed earliest</option>
              </select></div>
            <label className="fx" style={{ fontWeight: 600 }}><input className="ck2" type="checkbox" name="instock" value="1" checked={f.inStockOnly} onChange={(e) => change({ inStockOnly: e.target.checked })} /> In stock only</label>
            <div className="fx">
              <noscript><button type="submit" className="btn">Apply</button></noscript>
              {filtered && <button type="button" className="btn out" onClick={() => change({ q: undefined, category: undefined, tag: undefined, cut: undefined, inStockOnly: false, maxPrice: undefined, sort: "name" })}>Clear</button>}
            </div>
          </div>
        </details>
      </form>

      <h2 aria-live="polite" style={{ fontSize: 22, marginBottom: 10 }}>{shown.length} {shown.length === 1 ? "product" : "products"}{filtered ? " match your filters" : ""}</h2>
      {shown.length === 0 ? (
        <p className="status">No products match. Try clearing a filter or searching for something else.</p>
      ) : (
        <div className="card" style={{ overflow: "hidden" }}>
          <BoardHead />
          <ul>{shown.map((p) => <BoardRow key={p.id} p={p} />)}</ul>
        </div>
      )}
    </>
  );
}
