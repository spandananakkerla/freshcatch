import type { Metadata } from "next";
import AdminSupportView from "@/frontend/views/admin/AdminSupportView";
import { requirePermission, storeScope } from "@/backend/auth/admin";
import { pageLimit } from "@/shared/rules/paging";
import { listAdminTickets } from "@/backend/services/admin/support";
import { TICKET_PRIORITY_LABEL, TICKET_SOURCE_LABEL, TICKET_STATUS_LABEL, type TicketPriorityKey, type TicketSourceKey, type TicketStatusKey } from "@/shared/types/support";

export const metadata: Metadata = { title: "Admin: support tickets", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const pick = <T extends string>(v: string | undefined, allowed: Record<string, string>): T | null => (v && v in allowed ? (v as T) : null);

export default async function AdminSupportPage({ searchParams }: { searchParams: Promise<{ status?: string; source?: string; priority?: string; limit?: string }> }) {
  const { ctx } = await requirePermission("tickets.view");
  const sp = await searchParams;
  const filters = { status: pick<TicketStatusKey>(sp.status, TICKET_STATUS_LABEL), source: pick<TicketSourceKey>(sp.source, TICKET_SOURCE_LABEL), priority: pick<TicketPriorityKey>(sp.priority, TICKET_PRIORITY_LABEL) };
  const { rows, total } = await listAdminTickets({ status: filters.status ?? undefined, source: filters.source ?? undefined, priority: filters.priority ?? undefined }, pageLimit(sp.limit, 25), storeScope(ctx));
  return <AdminSupportView tickets={rows} total={total} filters={filters} />;
}
