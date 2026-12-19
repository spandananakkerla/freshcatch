import { prisma } from "@/backend/db/client";
import { costOfGrams } from "@/shared/rules/cost";
import { istToday } from "@/shared/rules/time";
import type { WasteReport } from "@/shared/types/traceability";

// What was received and what was thrown away, for the stores being looked at (D-199). Wasted stock is whatever was written off as
// spoiled or missing, plus what was unsold at the end of the day (the daily roll-over writes that off).

/** Groups the free-text reasons: "Unsold at end of 2026-12-18" is one reason, the rest by their own words. */
export function reasonGroup(reason: string | null): string {
  const r = (reason ?? "").trim();
  if (!r) return "No reason given";
  if (/^unsold at end of/i.test(r)) return "Unsold at the end of the day";
  return r.length > 40 ? `${r.slice(0, 40)}...` : r.charAt(0).toUpperCase() + r.slice(1);
}

export async function wasteReport(storeIds: number[], days: number, showCost = false): Promise<WasteReport> {
  const today = istToday();
  const from = new Date(today.getTime() - (days - 1) * 86_400_000);
  const where = { at: { gte: from }, batch: { darkStoreId: { in: storeIds } } };
  const [wasted, received] = await Promise.all([
    prisma.stockMovement.findMany({ where: { ...where, type: "WASTE" }, select: { grams: true, reason: true, at: true, batch: { select: { costPerKgPaise: true, product: { select: { name: true } } } } } }),
    prisma.stockMovement.findMany({ where: { ...where, type: "RECEIVE" }, select: { grams: true, batch: { select: { costPerKgPaise: true, product: { select: { name: true } } } } } }),
  ]);
  const reasons = new Map<string, number>(), products = new Map<string, { receivedG: number; wastedG: number }>(), daysMap = new Map<string, number>();
  const p = (n: string) => products.get(n) ?? { receivedG: 0, wastedG: 0 };
  for (const m of received) { const e = p(m.batch.product.name); e.receivedG += m.grams; products.set(m.batch.product.name, e); }
  for (const m of wasted) {
    reasons.set(reasonGroup(m.reason), (reasons.get(reasonGroup(m.reason)) ?? 0) + m.grams);
    const e = p(m.batch.product.name); e.wastedG += m.grams; products.set(m.batch.product.name, e);
    const k = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(m.at); daysMap.set(k, (daysMap.get(k) ?? 0) + m.grams);
  }
  const receivedG = received.reduce((s, m) => s + m.grams, 0), wastedG = wasted.reduce((s, m) => s + m.grams, 0);
  const label = (iso: string) => new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
  return {
    receivedG, wastedG, wastePct: receivedG > 0 ? Math.round((wastedG / receivedG) * 1000) / 10 : 0,
    byReason: [...reasons.entries()].map(([name, grams]) => ({ name, grams })).sort((a, b) => b.grams - a.grams).slice(0, 8),
    byProduct: [...products.entries()].map(([name, v]) => ({ name, ...v, pct: v.receivedG > 0 ? Math.round((v.wastedG / v.receivedG) * 1000) / 10 : 0 })).filter((x) => x.wastedG > 0).sort((a, b) => b.wastedG - a.wastedG),
    cost: showCost ? costSide(wasted, received) : null,
    byDay: Array.from({ length: days }, (_, i) => { const d = new Date(from.getTime() + i * 86_400_000).toISOString().slice(0, 10); return { label: label(d), grams: daysMap.get(d) ?? 0 }; }),
  };
}

type Moved = Array<{ grams: number; batch: { costPerKgPaise: number | null; product: { name: string } } }>;

/** What the waste and the stock received cost, from the lots that have a cost. Grams in lots without a cost are counted apart, not guessed. */
function costSide(wasted: Moved, received: Moved): NonNullable<WasteReport["cost"]> {
  const per = new Map<string, number>();
  let wastedPaise = 0, receivedPaise = 0, unknownG = 0;
  for (const m of wasted) {
    if (m.batch.costPerKgPaise === null) { unknownG += m.grams; continue; }
    const c = costOfGrams(m.grams, m.batch.costPerKgPaise);
    wastedPaise += c; per.set(m.batch.product.name, (per.get(m.batch.product.name) ?? 0) + c);
  }
  for (const m of received) if (m.batch.costPerKgPaise !== null) receivedPaise += costOfGrams(m.grams, m.batch.costPerKgPaise);
  return { wastedPaise, receivedPaise, unknownG, byProduct: [...per.entries()].map(([name, paise]) => ({ name, paise })).sort((a, b) => b.paise - a.paise) };
}
