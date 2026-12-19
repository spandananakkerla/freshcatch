// Price history, reorder, pricing and supplier performance pages (D-204). Money in paise, weights in grams.
export interface PricePoint { at: Date; label: string; supplier: string; costPerKgPaise: number; lotCode: string | null }
export interface PriceHistory {
  product: { id: number; name: string };
  points: PricePoint[];
  bySupplier: Array<{ supplier: string; count: number; min: number; max: number; avg: number; last: number }>;
  jump: { pct: number; flagged: boolean } | null;
  estimatedLots: number; // lots left out because their cost is a demo estimate
  selling: Array<{ at: Date; actor: string; cut: string; fromPaise: number | null; toPaise: number | null }>;
}
export interface ReorderRow { productId: number; name: string; avgDailyG: number; bookedTomorrowG: number; wastePct: number; openPoG: number; suggestedG: number; lastCostPerKgPaise: number | null; estimatedCost: boolean }
export interface PricingRow { cutId: number; productId: number; product: string; cut: string; pricePerKgPaise: number; yieldPercent: number; costNetPaise: number | null; costEstimated: boolean; marginPct: number | null; status: string; suggestedPaise: number | null }
export interface SupplierPerfRow { id: number; name: string; active: boolean; deliveries: number; weighedG: number; rejectedG: number; warmDeliveries: number; avgTempC: number | null; onTime: number; late: number; priceChangePct: number | null; wasteG: number; score: number | null; band: string }
