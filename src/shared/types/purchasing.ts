// Purchase orders and supplier invoices on the admin pages (D-203).
export interface PoLineRow { id: number; productId: number; product: string; orderedG: number; receivedG: number; agreedCostPerKgPaise: number | null }
export interface PoRow { id: number; supplier: string; supplierId: number; status: string; expectedOn: Date | null; note: string | null; createdAt: Date; lines: PoLineRow[]; receivedValuePaise: number | null; invoices: Array<{ id: number; number: string; amountPaise: number }> }
export interface OpenPoLine { lineId: number; poId: number; supplierId: number; supplier: string; productId: number; product: string; remainingG: number }
export interface InvoiceRow { id: number; supplier: string; supplierId: number; number: string; invoiceDate: Date; dueOn: Date; amountPaise: number; gstPaise: number; paidOn: Date | null; paidRef: string | null; state: string; poId: number | null; expectedPaise: number | null; differencePaise: number | null; flagged: boolean }
export interface PayablesSummary { owedPaise: number; owedCount: number; overduePaise: number; overdueCount: number; dueSoonPaise: number; dueSoonCount: number; paidThisMonthPaise: number; inputGstPaise: number }
