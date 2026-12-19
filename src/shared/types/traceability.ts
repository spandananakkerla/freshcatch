// Traceability and wastage (D-199). Weights in grams.
export interface TraceLot { batchId: number; lotCode: string | null; productName: string; origin: string | null; supplier: string | null; landedAt: Date | null; receivedOn: Date; grams: number }
export interface TraceItem { itemId: number; productName: string; cutName: string; orderedNetG: number; packedNetG: number | null; lots: TraceLot[] }
export interface OrderTrace { orderId: number; status: string; customer: string; store: string; slotDay: Date; items: TraceItem[] }
export interface LotTrace { lot: TraceLot & { grossReceived: number; onHandG: number; reservedG: number; store: string; expiresOn: Date }; orders: Array<{ orderId: number; status: string; customer: string; slotDay: Date; grams: number }>; usedG: number }
export interface WasteReport {
  receivedG: number; wastedG: number; wastePct: number;
  byReason: Array<{ name: string; grams: number }>;
  byProduct: Array<{ name: string; receivedG: number; wastedG: number; pct: number }>;
  byDay: Array<{ label: string; grams: number }>;
  /** The money side, only for roles with costs.view (D-200). */
  cost: { wastedPaise: number; receivedPaise: number; byProduct: Array<{ name: string; paise: number }>; unknownG: number } | null;
}
