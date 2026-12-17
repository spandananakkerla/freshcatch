import type { Metadata } from "next";
import { notFound } from "next/navigation";
import TicketDetailView from "@/frontend/views/TicketDetailView";
import { requireUser } from "@/backend/auth/session";
import { getTicketForUser } from "@/backend/services/support";

export const metadata: Metadata = { title: "Support ticket", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function TicketPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const user = await requireUser(`/support/${Number.isInteger(id) ? id : ""}`);
  const ticket = Number.isInteger(id) && id > 0 ? await getTicketForUser(user.id, id) : null;
  if (!ticket) notFound(); // someone else's ticket looks exactly like a missing one
  return <TicketDetailView ticket={ticket} />;
}
