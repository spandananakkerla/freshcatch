import type { Metadata } from "next";
import { requirePermission } from "@/backend/auth/admin";
import AdminProductFormView from "@/frontend/views/admin/AdminProductFormView";

export const metadata: Metadata = { title: "Admin: add product", robots: { index: false, follow: false } };

export default async function NewProductPage() {
  await requirePermission("products.edit");
  return <AdminProductFormView product={null} />;
}
