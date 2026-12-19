import type { Metadata } from "next";
import AdminOutboxView from "@/frontend/views/admin/AdminOutboxView";
import { requirePermission } from "@/backend/auth/admin";
import { listOutbox } from "@/backend/services/admin/outbox";
import { can } from "@/shared/rules/permissions";
import { pageLimit } from "@/shared/rules/paging";

export const metadata: Metadata = { title: "Admin: emails", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminOutboxPage({ searchParams }: { searchParams: Promise<{ limit?: string }> }) {
  const { ctx } = await requirePermission("outbox.view");
  const limit = pageLimit((await searchParams).limit, 25);
  const secrets = can(ctx.permissions, "outbox.secrets");
  const { rows, total } = await listOutbox(limit, secrets);
  return <AdminOutboxView rows={rows} total={total} limit={limit} secrets={secrets} />;
}
