import type { Metadata } from "next";
import AdminProductsView from "@/frontend/views/admin/AdminProductsView";
import { requirePermission } from "@/backend/auth/admin";
import { listAdminProducts } from "@/backend/services/admin/catalogue";

export const metadata: Metadata = { title: "Admin: products", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminProductsPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  await requirePermission("products.view");
  const sp = await searchParams;
  return <AdminProductsView products={await listAdminProducts()} saved={sp.saved === "1"} />;
}
