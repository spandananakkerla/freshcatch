import type { Metadata } from "next";
import ProductsView from "@/frontend/views/ProductsView";
import { activeCategories } from "@/backend/services/categories";
import { listProducts } from "@/backend/services/catalogue";
import { getStoreChoice } from "@/backend/services/store";
import { filtersFromParams } from "@/shared/rules/product-filter";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Fresh fish, chicken, mutton and prawns",
  description: "Browse fresh chicken, mutton, fish and prawns. Filter by category, occasion and cut. Priced per kg, cut after you order.",
  alternates: { canonical: "/products" },
};

type SP = Record<string, string | string[] | undefined>;

export default async function ProductsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { store } = await getStoreChoice();
  // The whole list is sent once; the page filters it in the browser (D-099). The address still says which filters apply.
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) { const one = Array.isArray(v) ? v[0] : v; if (one !== undefined) params.set(k, one); }
  const filters = filtersFromParams(params);
  const products = store ? await listProducts(store, { sort: "name" }) : [];
  const categories = (await activeCategories()).map((c) => ({ key: c.key, label: c.name }));
  return <ProductsView storeName={store?.name ?? null} products={products} filters={filters} categories={categories} />;
}
