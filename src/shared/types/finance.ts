// Payments ledger and GST report (D-198). Money in paise.
export interface LedgerRow { paymentId: number; orderId: number; at: Date; customer: string; store: string; method: string; provider: string | null; status: string; amountPaise: number; last4: string | null; txnId: string | null; orderStatus: string }
export interface LedgerSummary { collectedPaise: number; codCollectedPaise: number; codPendingPaise: number; codPendingCount: number; refundedPaise: number; refundedCount: number; failedCount: number; byMethod: Array<{ name: string; count: number; paise: number }> }
export interface GstCodeRow { code: string; description: string; ratePercent: number; taxablePaise: number; cgstPaise: number; sgstPaise: number; totalPaise: number }
export interface InvoiceRow { orderId: number; date: Date; store: string; gstin: string | null; customer: string; taxablePaise: number; cgstPaise: number; sgstPaise: number; totalPaise: number }
export interface GstReport { byCode: GstCodeRow[]; invoices: InvoiceRow[]; totals: { taxablePaise: number; cgstPaise: number; sgstPaise: number; totalPaise: number; orders: number } }

/** Sales against the purchase cost of the stock that was sold (D-200). `unknownItems` had no cost recorded and are left out, never guessed. */
export interface MarginRow { name: string; kg: number; salesPaise: number; costPaise: number; marginPaise: number; marginPct: number | null }
export interface MarginReport { rows: MarginRow[]; totals: { salesPaise: number; costPaise: number; marginPaise: number; marginPct: number | null }; itemsCounted: number; unknownItems: number; estimatedShare: number }
