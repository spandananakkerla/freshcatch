import Link from "next/link";
import ProductForm from "@/frontend/components/admin/ProductForm";
import type { AdminProductDetail } from "@/shared/types/admin";

export default function AdminProductFormView({ product, categories }: { product: AdminProductDetail | null; categories: Array<{ key: string; label: string }> }) {
  return (
    <>
      <nav className="crumbs" aria-label="Breadcrumb"><Link href="/admin/products">Products</Link> › <span aria-current="page">{product ? product.name : "New product"}</span></nav>
      <div className="ttl"><h1>{product ? `Edit ${product.name}` : "Add a product"}</h1></div>
      <ProductForm product={product} categories={categories} />
    </>
  );
}
