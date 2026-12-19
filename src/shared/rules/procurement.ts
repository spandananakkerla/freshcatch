// Price history, reorder suggestions, pricing warnings and supplier scores (D-204). Pure code. Weights in grams, money in paise.
// Cost is per kg as received (before trimming); a selling price is per kg of the finished cut, so a cut's cost is the received cost divided
// by its yield.

export interface PriceStats { min: number; max: number; avg: number; last: number; count: number }
export function priceStats(prices: readonly number[]): PriceStats | null {
  if (prices.length === 0) return null;
  return { min: Math.min(...prices), max: Math.max(...prices), avg: Math.round(prices.reduce((a, b) => a + b, 0) / prices.length), last: prices[prices.length - 1], count: prices.length };
}

/** How far the latest price is from the average of the up to five before it. Flagged when the move is 10% or more either way. */
export function priceJump(latest: number, earlier: readonly number[], flagPct = 10): { pct: number; flagged: boolean } | null {
  const base = earlier.slice(-5);
  if (base.length === 0) return null;
  const avg = base.reduce((a, b) => a + b, 0) / base.length;
  if (avg <= 0) return null;
  const pct = Math.round(((latest - avg) / avg) * 1000) / 10;
  return { pct, flagged: Math.abs(pct) >= flagPct };
}

export const SAFETY = 0.15;
export const MAX_WASTE_ALLOWANCE = 0.3;

export interface ReorderInput { avgDailyG: number; bookedTomorrowG: number; wastePct: number; openPoG: number }
/**
 * How much to order for tomorrow, in grams as received. Tomorrow's demand is the larger of the recent daily average and what is already
 * booked; add 15% for a bad day; add back what usually goes to waste (up to 30%); take away what is already on order. Rounded up to 500 g.
 */
export function reorderG(i: ReorderInput): number {
  const demand = Math.max(i.avgDailyG, i.bookedTomorrowG);
  if (demand <= 0) return 0;
  const waste = Math.min(Math.max(i.wastePct, 0), MAX_WASTE_ALLOWANCE);
  const need = (demand * (1 + SAFETY)) / (1 - waste) - i.openPoG;
  return need <= 0 ? 0 : Math.ceil(need / 500) * 500;
}

/** Cost of one kg of the finished cut: the cost of the weight as received divided by the cut's yield. */
export const costPerNetKgPaise = (costPerRawKgPaise: number, yieldPercent: number): number => Math.round((costPerRawKgPaise * 100) / yieldPercent);

/** The share of the selling price that is left after the cost, as a percentage (negative when it sells below cost). */
export const cutMarginPct = (pricePerKgPaise: number, costNetPaise: number): number => (pricePerKgPaise > 0 ? Math.round(((pricePerKgPaise - costNetPaise) / pricePerKgPaise) * 1000) / 10 : 0);

export type PricingStatus = "LOSS" | "LOW" | "OK";
export const pricingStatus = (marginPct: number, targetPct: number): PricingStatus => (marginPct < 0 ? "LOSS" : marginPct < targetPct ? "LOW" : "OK");
export const PRICING_LABEL: Record<PricingStatus, string> = { LOSS: "Below cost", LOW: "Margin too low", OK: "OK" };
export const DEFAULT_TARGET_MARGIN_PCT = 20;

/** The lowest price per kg that reaches the target margin, rounded up to a whole rupee. */
export const priceForMargin = (costNetPaise: number, targetPct: number): number => (targetPct >= 95 ? 0 : Math.ceil(costNetPaise / (1 - targetPct / 100) / 100) * 100);

export interface SupplierFacts { deliveries: number; weighedG: number; rejectedG: number; warmDeliveries: number; onTime: number | null; late: number | null }
/**
 * A score from 0 to 100: 40 points for how much of what arrived was accepted, 30 for deliveries at or under 4 degrees C, 30 for arriving on
 * the expected day (only when there were purchase orders with a date; otherwise those 30 points are left out and the score is scaled).
 */
export function supplierScore(f: SupplierFacts): number | null {
  if (f.deliveries === 0 || f.weighedG <= 0) return null;
  const accepted = 1 - f.rejectedG / f.weighedG;
  const cold = 1 - f.warmDeliveries / f.deliveries;
  const dated = f.onTime !== null && f.late !== null && f.onTime + f.late > 0 ? f.onTime / (f.onTime + f.late) : null;
  const points = 40 * accepted + 30 * cold + (dated === null ? 0 : 30 * dated);
  return Math.round(dated === null ? (points / 70) * 100 : points);
}
export const scoreBand = (score: number | null): "GOOD" | "WATCH" | "POOR" | "NONE" => (score === null ? "NONE" : score >= 85 ? "GOOD" : score >= 65 ? "WATCH" : "POOR");
