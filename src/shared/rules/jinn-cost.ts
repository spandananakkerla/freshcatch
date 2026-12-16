// What Jinn's AI calls cost (D-117). Prices for Claude Haiku 5.5, per million tokens, from the model price list cached on
// 2026-11-03; change them here when the price changes. Shown to admins as an estimate, never as a bill.
export const USD_PER_M_INPUT = 0.1;
export const USD_PER_M_OUTPUT = 0.5;
export const RUPEES_PER_USD = 90;

/** Estimated cost of the given tokens, in paise (rounded up to the next paisa, 0 for no tokens). */
export function estimatePaise(inputTokens: number, outputTokens: number): number {
  const usd = (inputTokens * USD_PER_M_INPUT + outputTokens * USD_PER_M_OUTPUT) / 1_000_000;
  return usd > 0 ? Math.max(1, Math.ceil(usd * RUPEES_PER_USD * 100)) : 0;
}
