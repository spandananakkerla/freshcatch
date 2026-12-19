import type { Metadata } from "next";
import AdminChatsView from "@/frontend/views/admin/AdminChatsView";
import { requireHeadAdminContext } from "@/backend/auth/admin";
import { getChatTraces } from "@/backend/services/admin/chat-traces";

export const metadata: Metadata = { title: "Admin: Jinn traces", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminChatsPage({ searchParams }: { searchParams: Promise<{ verdict?: string; mode?: string; days?: string }> }) {
  const { ctx } = await requireHeadAdminContext();
  if (!ctx.current) return null;
  const q = await searchParams;
  const verdict = ["ok", "escalate", "refuse"].includes(q.verdict ?? "") ? q.verdict : undefined;
  const mode = ["ai", "basic"].includes(q.mode ?? "") ? q.mode : undefined;
  const days = [1, 7, 30].includes(Number(q.days)) ? Number(q.days) : 7;
  const { rows, stats } = await getChatTraces({ verdict, mode, days });
  return <AdminChatsView rows={rows} stats={stats} verdict={verdict ?? null} mode={mode ?? null} days={days} />;
}
