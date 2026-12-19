import Link from "next/link";
import LocationRequired from "@/frontend/components/layout/LocationRequired";
import ProductBrowser from "@/frontend/components/product/ProductBrowser";
import type { ProductFilterState } from "@/shared/rules/product-filter";
import type { ProductView } from "@/shared/types/catalogue";

interface Props { storeName: string | null; products: ProductView[]; filters: ProductFilterState; categories: Array<{ key: string; label: string }> }

export default function ProductsView({ storeName, products, filters, categories }: Props) {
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

      <ProductBrowser products={products} initial={filters} categories={categories} />
    </div>
  );
}
