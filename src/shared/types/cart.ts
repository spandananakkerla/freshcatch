import type { CategoryKey } from "../labels";
import type { Totals } from "../rules/pricing";

// Data shapes for the cart. The backend prices and checks the cart, the frontend renders it.

export type LineIssue = "UNAVAILABLE" | "SOLD_OUT" | "NOT_ENOUGH";

export interface CartLine {
  id: number;
  productId: number;
  slug: string;
  images: import("../images").ImageSet | null; // the cut's picture, else the product's
  name: string;
  category: CategoryKey;
  cutName: string;
  productCutId: number;
  netG: number;
  qty: number;
  cleaning: boolean;
  pricePerKgPaise: number;
  yieldPercent: number;
  weightPaise: number;
  cleaningPaise: number;
  issue: LineIssue | null;
}

export interface CartView {
  lines: CartLine[];
  totals: Totals;
  cleaningFeePaise: number;
  deliveryFeePaise: number;
  minOrderPaise: number;
  count: number; // total packs
  hasIssues: boolean;
  canCheckout: boolean;
}
