import { prisma } from "@/backend/db/client";
import { estimatePaise } from "@/shared/rules/jinn-cost";
import type { TraceRow, TraceStats } from "@/shared/types/chat-traces";

export interface TraceFilter { verdict?: string; mode?: string; days?: number }

/** The latest Jinn turns (newest first) and totals for the same period. Admin pages only. */
export async function getChatTraces(f: TraceFilter): Promise<{ rows: TraceRow[]; stats: TraceStats }> {
  const since = new Date(Date.now() - (f.days ?? 7) * 86_400_000);
  const where = { createdAt: { gte: since }, ...(f.verdict ? { verdict: f.verdict } : {}), ...(f.mode ? { mode: f.mode } : {}) };
  const [rows, agg, ai, replaced, tickets] = await Promise.all([
    prisma.chatTrace.findMany({ where, orderBy: { id: "desc" }, take: 100 }),
    prisma.chatTrace.aggregate({ where, _count: true, _avg: { latencyMs: true }, _sum: { inputTokens: true, outputTokens: true } }),
    prisma.chatTrace.count({ where: { ...where, mode: "ai" } }),
    prisma.chatTrace.count({ where: { ...where, verdict: { not: "ok" } } }),
    prisma.chatTrace.count({ where: { ...where, ticketId: { not: null } } }),
  ]);
  const users = await prisma.user.findMany({ where: { id: { in: [...new Set(rows.map((r) => r.userId).filter((x): x is number => x !== null))] } }, select: { id: true, name: true } });
  const name = new Map(users.map((u) => [u.id, u.name]));
  const inT = agg._sum.inputTokens ?? 0;
  const outT = agg._sum.outputTokens ?? 0;
  return {
    rows: rows.map((r) => ({
      id: r.id, at: r.createdAt.toISOString(), mode: r.mode, lang: r.lang, intent: r.intent, verdict: r.verdict, question: r.question, reply: r.reply,
      tools: (r.tools as TraceRow["tools"] | null) ?? [], sources: (r.sources as string[] | null) ?? [], ticketId: r.ticketId, model: r.model,
      inputTokens: r.inputTokens, outputTokens: r.outputTokens, latencyMs: r.latencyMs, who: r.userId ? name.get(r.userId) ?? "Customer" : "Guest",
    })),
    stats: { turns: agg._count, ai, basic: agg._count - ai, replaced, tickets, avgMs: Math.round(agg._avg.latencyMs ?? 0), inputTokens: inT, outputTokens: outT, costPaise: estimatePaise(inT, outT) },
  };
}
