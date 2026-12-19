import type { CategoryKey, CutKey, TagKey } from "../labels";
import type { ProductView } from "../types/catalogue";

// Filtering and sorting of the product list, done in the browser on the full list (D-099). The same function builds the
// first page on the server, so the page works before and without scripts.

export const CUT_FILTER_OPTIONS: CutKey[] = ["WHOLE", "CURRY_CUT", "BONELESS", "WHOLE_SKIN_OFF"];

export type SortKey = "name" | "price-asc" | "price-desc" | "landed";

export interface ProductFilterState {
  q?: string;
  category?: CategoryKey;
  tag?: TagKey;
  cut?: CutKey;
  inStockOnly: boolean;
  maxPrice?: number; // rupees per kg
  sort: SortKey;
}

export const EMPTY_FILTERS: ProductFilterState = { inStockOnly: false, sort: "name" };

export function filterProducts(all: ProductView[], f: ProductFilterState): ProductView[] {
  const q = f.q?.trim().toLowerCase();
  const out = all.filter((p) => {
    if (f.category && p.category !== f.category) return false;
    if (f.tag && !p.tags.includes(f.tag)) return false;
    if (f.cut && !p.cuts.some((c) => c.cut === f.cut)) return false;
    if (f.inStockOnly && p.stockState === "SOLD_OUT") return false;
    if (f.maxPrice && p.fromPricePerKgPaise > f.maxPrice * 100) return false;
    if (q && !p.name.toLowerCase().includes(q) && !p.description.toLowerCase().includes(q)) return false;
    return true;
  });
  const by = (cmp: (a: ProductView, b: ProductView) => number) => out.sort((a, b) => cmp(a, b) || a.name.localeCompare(b.name));
  if (f.sort === "price-asc") return by((a, b) => a.fromPricePerKgPaise - b.fromPricePerKgPaise);
  if (f.sort === "price-desc") return by((a, b) => b.fromPricePerKgPaise - a.fromPricePerKgPaise);
  if (f.sort === "landed") return by((a, b) => (a.landedAt?.getTime() ?? Infinity) - (b.landedAt?.getTime() ?? Infinity));
  return by(() => 0);
}

export const isFiltered = (f: ProductFilterState): boolean => !!(f.q || f.category || f.tag || f.cut || f.inStockOnly || f.maxPrice);

const TAGS: TagKey[] = ["BIRYANI", "CURRY", "GRILL_BBQ", "HIGH_PROTEIN_KETO"];

/** Reads filters from a web address's query string; anything unknown is ignored. */
export function filtersFromParams(p: URLSearchParams): ProductFilterState {
  const cat = p.get("category") as CategoryKey | null;
  const tag = p.get("tag") as TagKey | null;
  const cut = p.get("cut") as CutKey | null;
  const sort = p.get("sort");
  const max = Number(p.get("max"));
  return {
    q: p.get("q")?.slice(0, 80) || undefined,
    category: cat && /^[A-Z][A-Z0-9_]{1,29}$/.test(cat) ? cat : undefined, // whether it exists is decided from the database, an unknown one just shows nothing
    tag: tag && TAGS.includes(tag) ? tag : undefined,
    cut: cut && CUT_FILTER_OPTIONS.includes(cut) ? cut : undefined,
    inStockOnly: p.get("instock") === "1",
    maxPrice: max > 0 ? max : undefined,
    sort: sort === "price-asc" || sort === "price-desc" || sort === "landed" ? sort : "name",
  };
}

/** The query string for a set of filters (empty when nothing is set). */
export function paramsFromFilters(f: ProductFilterState): string {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.category) p.set("category", f.category);
  if (f.tag) p.set("tag", f.tag);
  if (f.cut) p.set("cut", f.cut);
  if (f.maxPrice) p.set("max", String(f.maxPrice));
  if (f.sort !== "name") p.set("sort", f.sort);
  if (f.inStockOnly) p.set("instock", "1");
  return p.toString();
}
