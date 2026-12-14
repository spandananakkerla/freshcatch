import type { Metadata } from "next";
import SupportView from "@/frontend/views/SupportView";
import { requireUser } from "@/backend/auth/session";
import { listTicketsForUser } from "@/backend/services/support";

export const metadata: Metadata = { title: "Support tickets", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function SupportPage() {
  const user = await requireUser("/support");
  return <SupportView tickets={await listTicketsForUser(user.id)} />;
}
