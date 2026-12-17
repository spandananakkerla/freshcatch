import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AdminTicketView from "@/frontend/views/admin/AdminTicketView";
import { requireAdminContext } from "@/backend/auth/admin";
import { getAdminTicket } from "@/backend/services/admin/support";

export const metadata: Metadata = { title: "Admin: ticket", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminTicketPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminContext();
  const id = Number((await params).id);
  const ticket = Number.isInteger(id) && id > 0 ? await getAdminTicket(id) : null;
  if (!ticket) notFound();
  return <AdminTicketView ticket={ticket} />;
}
