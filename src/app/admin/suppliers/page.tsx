import type { Metadata } from "next";
import AdminSuppliersView from "@/frontend/views/admin/AdminSuppliersView";
import { requirePermission } from "@/backend/auth/admin";
import { listSuppliers } from "@/backend/services/admin/suppliers";

export const metadata: Metadata = { title: "Admin: suppliers", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminSuppliersPage() {
  await requirePermission("suppliers.manage");
  return <AdminSuppliersView suppliers={await listSuppliers()} />;
}
