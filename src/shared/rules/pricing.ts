// Pure cart maths (no database). Money in paise, weights in grams.
import { grossForNetG, linePricePaise } from "@/shared/rules/weights";

export interface PricedLine {
  pricePerKgPaise: number;
  yieldPercent: number;
  netG: number;
  qty: number;
  cleaning: boolean;
  productId: number;
}

export const DEFAULT_CLEANING_FEE_PAISE = 3000;

export function lineWeightPaise(l: Pick<PricedLine, "pricePerKgPaise" | "netG" | "qty">): number {
  return linePricePaise(l.pricePerKgPaise, l.netG) * l.qty;
}

/** Flat fee per cleaned pack (D-065): a line of 2 packs with cleaning costs 2 x fee. */
export function lineCleaningPaise(l: Pick<PricedLine, "qty" | "cleaning">, feePaise: number): number {
  return l.cleaning ? feePaise * l.qty : 0;
}

export interface Totals {
  weightPaise: number;
  cleaningPaise: number;
  subtotalPaise: number;
  deliveryFeePaise: number;
  totalPaise: number;
  /** How much more must be added to reach the store's minimum order, 0 if reached. */
  shortfallPaise: number;
}

export function cartTotals(lines: PricedLine[], opts: { cleaningFeePaise: number; deliveryFeePaise: number; minOrderPaise: number }): Totals {
  const weightPaise = lines.reduce((s, l) => s + lineWeightPaise(l), 0);
  const cleaningPaise = lines.reduce((s, l) => s + lineCleaningPaise(l, opts.cleaningFeePaise), 0);
  const subtotalPaise = weightPaise + cleaningPaise;
  const deliveryFeePaise = lines.length ? opts.deliveryFeePaise : 0;
  return {
    weightPaise,
    cleaningPaise,
    subtotalPaise,
    deliveryFeePaise,
    totalPaise: subtotalPaise + deliveryFeePaise,
    shortfallPaise: lines.length ? Math.max(0, opts.minOrderPaise - subtotalPaise) : 0,
  };
}

/** Gross grams needed per product: all cuts of one product draw from the same stock. */
export function grossNeededByProduct(lines: PricedLine[]): Map<number, number> {
  const need = new Map<number, number>();
  for (const l of lines) need.set(l.productId, (need.get(l.productId) ?? 0) + grossForNetG(l.netG, l.yieldPercent) * l.qty);
  return need;
}

/** Product ids whose combined cart demand exceeds the stock available (gross grams) at the store. */
export function shortProducts(lines: PricedLine[], availableGrossByProduct: Map<number, number>): number[] {
  const out: number[] = [];
  for (const [productId, need] of grossNeededByProduct(lines)) if (need > (availableGrossByProduct.get(productId) ?? 0)) out.push(productId);
  return out;
}
