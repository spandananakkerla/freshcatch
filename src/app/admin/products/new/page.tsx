import type { Metadata } from "next";
import { activeCategories } from "@/backend/services/categories";
import { requirePermission } from "@/backend/auth/admin";
import AdminProductFormView from "@/frontend/views/admin/AdminProductFormView";

export const metadata: Metadata = { title: "Admin: add product", robots: { index: false, follow: false } };

export default async function NewProductPage() {
  await requirePermission("products.edit");
  const categories = (await activeCategories(true)).map((c) => ({ key: c.key, label: c.name }));
  return <AdminProductFormView product={null} categories={categories} />;
}
