// Weight and price rules (design/system-architecture.md section 2). Grams and paise are integers.
export const PACK_SIZES_G = [250, 500, 1000] as const;
export type PackSizeG = (typeof PACK_SIZES_G)[number];

export function isPackSize(n: number): n is PackSizeG {
  return (PACK_SIZES_G as readonly number[]).includes(n);
}

/** Price for a net weight at a per-kg price, rounded to the nearest paisa. */
export function linePricePaise(pricePerKgPaise: number, netG: number): number {
  return Math.round((pricePerKgPaise * netG) / 1000);
}

/** Gross grams that must be taken from stock to deliver `netG` at the given yield percent. */
export function grossForNetG(netG: number, yieldPercent: number): number {
  if (yieldPercent <= 0 || yieldPercent > 100) throw new RangeError("yieldPercent must be 1..100");
  return Math.ceil((netG * 100) / yieldPercent);
}

/** Largest net weight deliverable from `grossG` of stock. */
export function maxNetFromGross(grossG: number, yieldPercent: number): number {
  return Math.max(0, Math.floor((grossG * yieldPercent) / 100));
}

/** Allowed packed-weight range around the ordered net weight (D-009: default -2% / +5%). */
export function toleranceBand(orderedNetG: number, underPct: number, overPct: number) {
  return {
    minG: Math.ceil(orderedNetG * (1 - underPct / 100)),
    maxG: Math.floor(orderedNetG * (1 + overPct / 100)),
  };
}

/**
 * Price is fixed at checkout. Over-packing is never charged. Packing below the band creates a credit
 * equal to the price of the shortfall against the ordered weight (D-009, D-033).
 */
export function creditForPack(
  pricePerKgPaise: number,
  orderedNetG: number,
  packedNetG: number,
  underPct: number,
): number {
  const { minG } = toleranceBand(orderedNetG, underPct, 0);
  if (packedNetG >= minG) return 0;
  return linePricePaise(pricePerKgPaise, orderedNetG - packedNetG);
}
