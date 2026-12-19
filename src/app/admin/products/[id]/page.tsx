import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AdminProductFormView from "@/frontend/views/admin/AdminProductFormView";
import { allCategories } from "@/backend/services/categories";
import { requirePermission } from "@/backend/auth/admin";
import { getAdminProduct } from "@/backend/services/admin/catalogue";

export const metadata: Metadata = { title: "Admin: edit product", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("products.edit");
  const id = Number((await params).id);
  const product = Number.isInteger(id) ? await getAdminProduct(id) : null;
  if (!product) notFound();
  // a product in a switched-off category keeps showing its own category in the list
  const categories = (await allCategories(true)).filter((c) => c.active || c.key === product.category).map((c) => ({ key: c.key, label: c.name }));
  return <AdminProductFormView product={product} categories={categories} />;
}
