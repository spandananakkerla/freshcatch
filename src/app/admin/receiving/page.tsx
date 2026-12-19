import type { Metadata } from "next";
import AdminReceivingView from "@/frontend/views/admin/AdminReceivingView";
import { requirePermission } from "@/backend/auth/admin";
import { listReceipts, receivingOptions } from "@/backend/services/admin/receiving";
import { can } from "@/shared/rules/permissions";
import { pageLimit } from "@/shared/rules/paging";

export const metadata: Metadata = { title: "Admin: receiving", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminReceivingPage({ searchParams }: { searchParams: Promise<{ limit?: string }> }) {
  const { ctx } = await requirePermission("receiving.record");
  if (!ctx.current) return null;
  const limit = pageLimit((await searchParams).limit, 15);
  const [options, list] = await Promise.all([receivingOptions(ctx.current.id), listReceipts([ctx.current.id], limit, can(ctx.permissions, "costs.view"))]);
  return <AdminReceivingView options={options} rows={list.rows} total={list.total} limit={limit} storeName={ctx.current.name} showCost={can(ctx.permissions, "costs.view")} />;
}
