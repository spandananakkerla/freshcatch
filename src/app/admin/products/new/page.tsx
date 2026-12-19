import type { Metadata } from "next";
import { requireHeadAdminContext } from "@/backend/auth/admin";
import AdminProductFormView from "@/frontend/views/admin/AdminProductFormView";

export const metadata: Metadata = { title: "Admin: add product", robots: { index: false, follow: false } };

export default async function NewProductPage() {
  await requireHeadAdminContext();
  return <AdminProductFormView product={null} />;
}
