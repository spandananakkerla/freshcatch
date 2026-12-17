import { prisma } from "@/backend/db/client";
import { ttlCache } from "@/backend/services/ttl-cache";
import { DEFAULT_DAILY_CAP_USD, aiGate, costMicroUsd, pauseMinutesFor, type AiGate } from "@/shared/rules/ai-budget";
import { istToday, slotStartsAt } from "@/shared/rules/time";

// The AI spend guard (D-153). Every AI call asks `aiAllowed()` first and reports what it used with `recordAiUsage()`.
// When the guard says no (switched off, the daily cap is reached, or the credits ran out) the caller uses its normal
// no-AI fallback, so nothing breaks in front of a customer. Settings: `ai_enabled` (false switches all AI off) and
// `ai_daily_cap_usd`; the pause after a billing or key error is kept in `ai_paused_until` so every server instance sees it.

export type AiKind = "jinn" | "recipe" | "summary";

const state = ttlCache(10_000, async () => {
  const [rows, spent] = await Promise.all([
    prisma.appSetting.findMany({ where: { key: { in: ["ai_enabled", "ai_daily_cap_usd", "ai_paused_until"] } } }),
    prisma.aiUsage.aggregate({ where: { createdAt: { gte: slotStartsAt(istToday(), "00:00") } }, _sum: { costMicroUsd: true } }),
  ]);
  const get = (k: string) => rows.find((r) => r.key === k)?.value;
  const cap = get("ai_daily_cap_usd");
  return {
    enabled: get("ai_enabled") !== false,
    capUsd: typeof cap === "number" && cap >= 0 ? cap : DEFAULT_DAILY_CAP_USD,
    pausedUntilMs: typeof get("ai_paused_until") === "number" ? (get("ai_paused_until") as number) : 0,
    spentMicro: spent._sum.costMicroUsd ?? 0,
  };
});

/** Whether an AI call may start now. A problem reading the settings never blocks a customer: the AI is simply not used. */
export async function aiAllowed(): Promise<AiGate> {
  try {
    const s = await state.get();
    return aiGate({ enabled: s.enabled, spentTodayMicroUsd: s.spentMicro, capUsd: s.capUsd, pausedUntilMs: s.pausedUntilMs, nowMs: Date.now() });
  } catch {
    return { ok: false, reason: "paused" };
  }
}

interface ApiUsage { input_tokens?: number | null; output_tokens?: number | null; cache_read_input_tokens?: number | null; cache_creation_input_tokens?: number | null }

/** Writes one AI call to the books. Never throws: the books must not break an answer. */
export async function recordAiUsage(kind: AiKind, model: string, usage: ApiUsage): Promise<void> {
  try {
    const u = { input: usage.input_tokens ?? 0, output: usage.output_tokens ?? 0, cacheRead: usage.cache_read_input_tokens ?? 0, cacheWrite: usage.cache_creation_input_tokens ?? 0 };
    await prisma.aiUsage.create({ data: { kind, model, inputTokens: u.input, outputTokens: u.output, cacheReadTokens: u.cacheRead, cacheWriteTokens: u.cacheWrite, costMicroUsd: costMicroUsd(u) } });
    state.clear(); // the next check counts this call
  } catch (e) {
    console.error(JSON.stringify({ level: "warn", msg: "ai usage not saved", err: e instanceof Error ? e.name : "error" }));
  }
}

/** After a failed AI call: an empty credit balance or a rejected key pauses all AI calls for a while (they use the fallbacks). */
export async function noteAiFailure(e: unknown): Promise<void> {
  try {
    const err = e as { status?: number; message?: string };
    const minutes = pauseMinutesFor({ status: err?.status, message: err?.message });
    if (minutes <= 0) return;
    const until = Date.now() + minutes * 60_000;
    await prisma.appSetting.upsert({ where: { key: "ai_paused_until" }, update: { value: until }, create: { key: "ai_paused_until", value: until } });
    state.clear();
    console.error(JSON.stringify({ level: "error", msg: "AI paused after a billing or key error", status: err?.status, minutes }));
  } catch { /* nothing more to do */ }
}

/** Makes a changed setting (switch or cap) count at once instead of after the short cache. */
export const forgetAiBudget = () => state.clear();

/** Today's estimated AI spend in US dollars and the cap, for the admin pages. */
export async function aiSpendToday(): Promise<{ spentUsd: number; capUsd: number; paused: boolean; enabled: boolean }> {
  const s = await state.get();
  return { spentUsd: s.spentMicro / 1_000_000, capUsd: s.capUsd, paused: s.pausedUntilMs > Date.now(), enabled: s.enabled };
}
