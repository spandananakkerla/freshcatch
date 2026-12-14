import type { Metadata } from "next";
import AdminProductFormView from "@/frontend/views/admin/AdminProductFormView";

export const metadata: Metadata = { title: "Admin: add product", robots: { index: false, follow: false } };

export default function NewProductPage() {
  return <AdminProductFormView product={null} />;
}
