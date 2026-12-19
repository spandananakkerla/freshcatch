import type { CategoryKey } from "../labels";

// GST on an order (D-110). Every price on the site already includes GST, so totals never change; this works out how much
// of each amount is tax. Fresh unpackaged meat and fish default to 0%, delivery and cleaning fees to 18%; both rates are
// settings. Deliveries stay inside one state, so the tax is split into CGST and SGST.

export const DEFAULT_GST_ITEMS_PERCENT = 0;
export const DEFAULT_GST_FEES_PERCENT = 18;

/** HSN codes for goods and SAC codes for services, as printed on the invoice. */
export const HSN: Record<string, string> = { FISH: "0302", PRAWNS: "0306", CHICKEN: "0207", MUTTON: "0204" };
export const SAC_DELIVERY = "9968";
export const SAC_CLEANING = "9997";

/** How much of an amount that already includes GST is the tax. */
export function gstIncluded(amountPaise: number, ratePercent: number): number {
  return ratePercent > 0 ? Math.round((amountPaise * ratePercent) / (100 + ratePercent)) : 0;
}

export interface GstLine { description: string; code: string; amountPaise: number; ratePercent: number; taxablePaise: number; cgstPaise: number; sgstPaise: number }
export interface GstTotals { taxablePaise: number; cgstPaise: number; sgstPaise: number; gstPaise: number; totalPaise: number }

export function gstLine(description: string, code: string, amountPaise: number, ratePercent: number): GstLine {
  const gst = gstIncluded(amountPaise, ratePercent);
  const cgst = Math.floor(gst / 2);
  return { description, code, amountPaise, ratePercent, taxablePaise: amountPaise - gst, cgstPaise: cgst, sgstPaise: gst - cgst };
}

export interface GstInput {
  items: { description: string; category: CategoryKey; amountPaise: number; hsn?: string }[]; // hsn comes from the category; the built-in codes are the fallback (D-202)
  cleaningPaise: number;
  deliveryPaise: number;
  itemsPercent: number;
  feesPercent: number;
}

/** Every line of the order with its tax, and the totals. The total always equals what the customer paid. */
export function gstBreakdown(i: GstInput): { lines: GstLine[]; totals: GstTotals } {
  const lines: GstLine[] = i.items.map((x) => gstLine(x.description, x.hsn ?? HSN[x.category] ?? "0000", x.amountPaise, i.itemsPercent));
  if (i.cleaningPaise > 0) lines.push(gstLine("Clean and scale", SAC_CLEANING, i.cleaningPaise, i.feesPercent));
  if (i.deliveryPaise > 0) lines.push(gstLine("Delivery", SAC_DELIVERY, i.deliveryPaise, i.feesPercent));
  const sum = (f: (l: GstLine) => number) => lines.reduce((a, l) => a + f(l), 0);
  const cgst = sum((l) => l.cgstPaise);
  const sgst = sum((l) => l.sgstPaise);
  return { lines, totals: { taxablePaise: sum((l) => l.taxablePaise), cgstPaise: cgst, sgstPaise: sgst, gstPaise: cgst + sgst, totalPaise: sum((l) => l.amountPaise) } };
}

// ---------- GSTIN ----------

const CODEPOINTS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/** The check character of the first 14 characters of a GSTIN. */
export function gstinCheckChar(first14: string): string {
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const v = CODEPOINTS.indexOf(first14[i]);
    const p = v * (i % 2 === 0 ? 1 : 2);
    sum += Math.floor(p / 36) + (p % 36);
  }
  return CODEPOINTS[(36 - (sum % 36)) % 36];
}

/** Why this GSTIN cannot be used, in plain words, or null when it is fine. */
export function gstinProblem(g: string): string | null {
  const v = g.trim().toUpperCase();
  if (!/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(v)) return "A GSTIN has 15 characters, like 36ABCDE1234F1Z5.";
  if (gstinCheckChar(v.slice(0, 14)) !== v[14]) return "That GSTIN does not look right: its last character is wrong.";
  return null;
}

/**
 * A made-up GSTIN that looks real, for sample stores. The tax-payer part is ABCDE1234F: its 4th character (D) is not a
 * valid tax-payer category, so no real PAN, and therefore no real GSTIN, can ever match it.
 */
export function dummyGstin(stateCode: string): string {
  const first14 = `${stateCode}ABCDE1234F1Z`;
  return first14 + gstinCheckChar(first14);
}

/** State codes used in GSTINs, for the metro cities. */
export const STATE_CODE: Record<string, string> = { Hyderabad: "36", Bengaluru: "29", Pune: "27", Mumbai: "27", Delhi: "07", Kolkata: "19", Chennai: "33", Ahmedabad: "24" };
