// Purchase cost of stock (D-200). The cost is per kg of the weight as received (before trimming), because that is what the supplier bills.
// All money is in paise, weights in grams.

/** What a quantity of stock cost: grams times the cost per kg. */
export const costOfGrams = (grams: number, costPerKgPaise: number): number => Math.round((grams * costPerKgPaise) / 1000);

/** Gross margin as a percentage of sales, or null when there are no sales. */
export const marginPct = (salesPaise: number, costPaise: number): number | null => (salesPaise > 0 ? Math.round(((salesPaise - costPaise) / salesPaise) * 1000) / 10 : null);

/** The share of a product's selling value per received kg that the demo assumes the purchase costs (70%). */
export const DEMO_COST_SHARE = 0.7;

/**
 * A demo estimate of the cost per kg received, used only for the automatic daily demo stock: what a received kg earns at the best-yielding
 * cut's price (price per kg times yield), times 70%. A real lot entered by an admin carries the real invoice cost instead.
 */
export function estimateCostPerKgPaise(cuts: ReadonlyArray<{ pricePerKgPaise: number; yieldPercent: number }>): number | null {
  const best = Math.max(0, ...cuts.map((c) => (c.pricePerKgPaise * c.yieldPercent) / 100));
  return best > 0 ? Math.round(best * DEMO_COST_SHARE) : null;
}
