import type { Metadata } from "next";
import AdminActivityView from "@/frontend/views/admin/AdminActivityView";
import { requirePermission } from "@/backend/auth/admin";
import { getAuditRows } from "@/backend/services/admin/audit-log";
import { pageLimit } from "@/shared/rules/paging";

export const metadata: Metadata = { title: "Admin: Activity log", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminActivityPage({ searchParams }: { searchParams: Promise<{ limit?: string }> }) {
  const { ctx } = await requirePermission("activity.view");
  if (!ctx.current) return null;
  const limit = pageLimit((await searchParams).limit);
  const { rows, total } = await getAuditRows(limit);
  return <AdminActivityView rows={rows} total={total} limit={limit} />;
}
