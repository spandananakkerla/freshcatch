import type { Metadata } from "next";
import SupportView from "@/frontend/views/SupportView";
import { requireUser } from "@/backend/auth/session";
import { listTicketsForUser } from "@/backend/services/support";
import { pageLimit } from "@/shared/rules/paging";

export const metadata: Metadata = { title: "Support tickets", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function SupportPage({ searchParams }: { searchParams: Promise<{ limit?: string }> }) {
  const user = await requireUser("/support");
  const limit = pageLimit((await searchParams).limit);
  const { tickets, total } = await listTicketsForUser(user.id, limit);
  return <SupportView tickets={tickets} total={total} limit={limit} />;
}
