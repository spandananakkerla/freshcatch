import type { Metadata } from "next";
import ProductsView, { CUT_FILTER_OPTIONS, type ProductFilterState } from "@/frontend/views/ProductsView";
import { listProducts } from "@/backend/services/catalogue";
import { getStoreChoice } from "@/backend/services/store";
import { isCategory, isTag } from "@/shared/labels";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Fresh fish, chicken, mutton and prawns",
  description: "Browse fresh chicken, mutton, fish and prawns. Filter by category, occasion and cut. Priced per kg, cut after you order.",
  alternates: { canonical: "/products" },
};

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function ProductsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { store } = await getStoreChoice();

  const cutParam = one(sp.cut);
  const sortParam = one(sp.sort);
  const maxParam = Number(one(sp.max));
  const filters: ProductFilterState = {
    q: one(sp.q)?.slice(0, 80),
    category: isCategory(one(sp.category)) ? (one(sp.category) as ProductFilterState["category"]) : undefined,
    tag: isTag(one(sp.tag)) ? (one(sp.tag) as ProductFilterState["tag"]) : undefined,
    cut: CUT_FILTER_OPTIONS.find((c) => c === cutParam),
    inStockOnly: one(sp.instock) === "1",
    maxPrice: maxParam > 0 ? maxParam : undefined,
    sort: sortParam === "price-asc" || sortParam === "price-desc" || sortParam === "landed" ? sortParam : "name",
  };

  const products = store
    ? await listProducts(store, { q: filters.q, category: filters.category, tag: filters.tag, cut: filters.cut, inStockOnly: filters.inStockOnly, maxPricePerKgRupees: filters.maxPrice, sort: filters.sort })
    : [];
  return <ProductsView storeName={store?.name ?? null} products={products} filters={filters} />;
}
