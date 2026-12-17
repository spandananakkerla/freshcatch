// The AI spend guard (D-153): what a call costs, when the daily cap is reached, and which errors mean "stop calling for a while".
// Prices are for Claude Haiku 5.5 up to 100,000 prompt tokens (Anthropic price list, checked 2026-12-17), in US dollars per
// million tokens. Change them here when the price changes.
export const PRICE_PER_MTOK = { input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.125 } as const;

/** Default daily cap in US dollars. The admin can change it (setting `ai_daily_cap_usd`). */
export const DEFAULT_DAILY_CAP_USD = 1;

export interface TokenUsage { input: number; output: number; cacheRead?: number; cacheWrite?: number }

/** Cost in millionths of a US dollar (rounded up, so a tiny call is never free in the books). */
export function costMicroUsd(u: TokenUsage): number {
  const micro = u.input * PRICE_PER_MTOK.input + u.output * PRICE_PER_MTOK.output + (u.cacheRead ?? 0) * PRICE_PER_MTOK.cacheRead + (u.cacheWrite ?? 0) * PRICE_PER_MTOK.cacheWrite;
  return micro > 0 ? Math.ceil(micro) : 0; // (tokens x $/MTok) is already in millionths of a dollar
}

export type AiGate = { ok: true } | { ok: false; reason: "switched_off" | "daily_cap" | "paused" };

/** Whether an AI call may start now, from the three switches. */
export function aiGate(args: { enabled: boolean; spentTodayMicroUsd: number; capUsd: number; pausedUntilMs: number; nowMs: number }): AiGate {
  if (!args.enabled) return { ok: false, reason: "switched_off" };
  if (args.pausedUntilMs > args.nowMs) return { ok: false, reason: "paused" };
  if (args.spentTodayMicroUsd >= Math.round(args.capUsd * 1_000_000)) return { ok: false, reason: "daily_cap" };
  return { ok: true };
}

/** How long to stop calling the AI after an error, in minutes (0 = keep trying; a one-off failure is not a reason to stop). */
export function pauseMinutesFor(err: { status?: number; message?: string }): number {
  const msg = (err.message ?? "").toLowerCase();
  if (/credit balance|billing|payment required|spend limit|usage limit|quota/.test(msg)) return 30; // credits or the Console limit are used up
  if (err.status === 401 || err.status === 403) return 60; // the key is wrong or revoked
  if (err.status === 402) return 30;
  return 0;
}
