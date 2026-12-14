// Pure rules for editing the catalogue (admin). No database, so they can be unit-tested.
import type { CutKey } from "../labels";

export interface CutDraft {
  cut: CutKey;
  pricePerKgPaise: number;
  yieldPercent: number;
  active: boolean;
}

export const MIN_PRICE_PER_KG_PAISE = 5_000; // Rs 50
export const MAX_PRICE_PER_KG_PAISE = 500_000; // Rs 5,000
export const MIN_YIELD_PERCENT = 20;

/** "Rohu Fish (Fresh)" -> "rohu-fish-fresh". */
export function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

/** Rupees typed in a form (for example "249.5") to integer paise, or null if it is not a number. */
export function rupeesToPaise(input: string | number): number | null {
  const n = typeof input === "number" ? input : Number(String(input).replace(/[,\s]/g, ""));
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100);
}

/** Problems with the cuts of one product; empty when they are fine. */
export function cutProblems(cuts: CutDraft[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const c of cuts) {
    if (seen.has(c.cut)) out.push("Each cut can only be listed once.");
    seen.add(c.cut);
    if (c.pricePerKgPaise < MIN_PRICE_PER_KG_PAISE || c.pricePerKgPaise > MAX_PRICE_PER_KG_PAISE) out.push("Price per kg must be between Rs 50 and Rs 5,000.");
    if (!Number.isInteger(c.yieldPercent) || c.yieldPercent < MIN_YIELD_PERCENT || c.yieldPercent > 100) out.push(`Yield must be a whole number from ${MIN_YIELD_PERCENT} to 100.`);
  }
  const active = cuts.filter((c) => c.active);
  if (active.length === 0) out.push("Keep at least one cut active.");
  // Boneless costs more than the bone-in cuts of the same product (contest rule).
  const boneless = active.find((c) => c.cut === "BONELESS");
  if (boneless) {
    const dearer = active.filter((c) => c.cut !== "BONELESS" && c.pricePerKgPaise >= boneless.pricePerKgPaise);
    if (dearer.length > 0) out.push("Boneless must cost more per kg than the other cuts of this product.");
  }
  return [...new Set(out)];
}
