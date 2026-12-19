import type { Metadata } from "next";
import AdminCategoriesView from "@/frontend/views/admin/AdminCategoriesView";
import { requirePermission } from "@/backend/auth/admin";
import { getAdminCategories } from "@/backend/services/categories";

export const metadata: Metadata = { title: "Admin: categories", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  await requirePermission("categories.edit");
  return <AdminCategoriesView categories={await getAdminCategories()} />;
}
