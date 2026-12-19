import type { Metadata } from "next";
import AdminCustomersView from "@/frontend/views/admin/AdminCustomersView";
import { requirePermission, storeScope } from "@/backend/auth/admin";
import { listCustomers } from "@/backend/services/admin/customers";
import { can } from "@/shared/rules/permissions";
import { pageLimit } from "@/shared/rules/paging";

export const metadata: Metadata = { title: "Admin: customers", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminCustomersPage({ searchParams }: { searchParams: Promise<{ q?: string; limit?: string }> }) {
  const { ctx } = await requirePermission("customers.view");
  const sp = await searchParams;
  const q = (sp.q ?? "").slice(0, 60);
  const { rows, total } = await listCustomers(q, pageLimit(sp.limit, 25), storeScope(ctx), can(ctx.permissions, "customers.contacts"));
  return <AdminCustomersView customers={rows} total={total} q={q} />;
}
