// Purchase orders and supplier invoices (D-203). Pure code. Weights in grams as received (before trimming), money in paise.

export type PoStatus = "ORDERED" | "PART_RECEIVED" | "RECEIVED" | "CANCELLED";
export const PO_LABEL: Record<PoStatus, string> = { ORDERED: "Ordered", PART_RECEIVED: "Part received", RECEIVED: "Received", CANCELLED: "Cancelled" };

/** The status of an order from how much of each line has come in. A cancelled order stays cancelled. */
export function poStatus(current: PoStatus, lines: ReadonlyArray<{ orderedG: number; receivedG: number }>): PoStatus {
  if (current === "CANCELLED") return "CANCELLED";
  if (lines.length > 0 && lines.every((l) => l.receivedG >= l.orderedG)) return "RECEIVED";
  return lines.some((l) => l.receivedG > 0) ? "PART_RECEIVED" : "ORDERED";
}

/** What the goods received so far are worth at the agreed price: this is what the supplier's invoice should be near. */
export const receivedValuePaise = (lines: ReadonlyArray<{ receivedG: number; agreedCostPerKgPaise: number }>): number =>
  lines.reduce((s, l) => s + Math.round((l.receivedG * l.agreedCostPerKgPaise) / 1000), 0);

export interface PoLineInput { productId: number; orderedG: number; agreedCostPerKgPaise: number }

export function purchaseOrderProblem(lines: readonly PoLineInput[]): string | null {
  if (lines.length === 0) return "Add at least one product to the order.";
  if (lines.length > 30) return "An order can have at most 30 lines.";
  if (new Set(lines.map((l) => l.productId)).size !== lines.length) return "Each product can appear only once on an order.";
  for (const l of lines) {
    if (!Number.isInteger(l.orderedG) || l.orderedG < 500 || l.orderedG > 1_000_000) return "Each weight must be from 0.5 kg to 1000 kg.";
    if (!Number.isInteger(l.agreedCostPerKgPaise) || l.agreedCostPerKgPaise < 100 || l.agreedCostPerKgPaise > 1_000_000) return "Each agreed price must be from Rs 1 to Rs 10,000 per kg.";
  }
  return null;
}

/** The due date: the invoice date plus the supplier's payment terms in days. */
export function dueDate(invoiceDate: Date, termsDays: number): Date { return new Date(invoiceDate.getTime() + termsDays * 86_400_000); }

export type InvoiceState = "PAID" | "OVERDUE" | "DUE_SOON" | "OPEN";
export const INVOICE_LABEL: Record<InvoiceState, string> = { PAID: "Paid", OVERDUE: "Overdue", DUE_SOON: "Due within 7 days", OPEN: "Not due yet" };
export function invoiceState(dueOn: Date, paidOn: Date | null, today: Date): InvoiceState {
  if (paidOn) return "PAID";
  const days = Math.round((dueOn.getTime() - today.getTime()) / 86_400_000);
  return days < 0 ? "OVERDUE" : days <= 7 ? "DUE_SOON" : "OPEN";
}

/** Compares the invoice with what was received at the agreed price. A difference over 1% or Rs 10 (whichever is larger) is flagged. */
export function invoiceMatch(invoicePaise: number, expectedPaise: number): { differencePaise: number; flagged: boolean } {
  const differencePaise = invoicePaise - expectedPaise;
  return { differencePaise, flagged: Math.abs(differencePaise) > Math.max(1000, Math.round(expectedPaise * 0.01)) };
}

export function invoiceProblem(i: { number: string; amountPaise: number; gstPaise: number }): string | null {
  if (i.number.trim().length < 1 || i.number.trim().length > 40) return "Enter the invoice number (up to 40 characters).";
  if (!Number.isInteger(i.amountPaise) || i.amountPaise < 100 || i.amountPaise > 500_000_000) return "Enter the invoice total in rupees.";
  if (!Number.isInteger(i.gstPaise) || i.gstPaise < 0 || i.gstPaise > i.amountPaise) return "The GST in the invoice cannot be more than the total.";
  return null;
}
