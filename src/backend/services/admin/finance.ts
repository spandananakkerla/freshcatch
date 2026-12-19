import { prisma } from "@/backend/db/client";
import { gstBreakdown, SAC_CLEANING, SAC_DELIVERY } from "@/shared/rules/gst";
import { istToday } from "@/shared/rules/time";
import type { CategoryKey } from "@/shared/labels";
import { categoryMap } from "@/backend/services/categories";
import { costOfGrams, marginPct } from "@/shared/rules/cost";
import type { GstCodeRow, GstReport, InvoiceRow, LedgerRow, LedgerSummary, MarginReport } from "@/shared/types/finance";

// Payments and GST for the stores being looked at (D-198). Orders are counted by delivery day (India time). The GST figures come from the
// same function as the customer's invoice (`gstBreakdown`), so the report adds up to the invoices.

const first = (name: string) => name.trim().split(/\s+/)[0] ?? "Customer";
const range = (days: number) => ({ from: new Date(istToday().getTime() - (days - 1) * 86_400_000), to: istToday() });

export async function paymentsLedger(storeIds: number[], days: number, limit: number): Promise<{ rows: LedgerRow[]; total: number; summary: LedgerSummary }> {
  const { from, to } = range(days);
  const where = { order: { darkStoreId: { in: storeIds }, slotInstance: { date: { gte: from, lte: to } } } };
  const [total, rows, all] = await Promise.all([
    prisma.payment.count({ where }),
    prisma.payment.findMany({ where, orderBy: { id: "desc" }, take: limit, include: { order: { select: { status: true, darkStore: { select: { name: true } }, user: { select: { name: true } } } } } }),
    prisma.payment.findMany({ where, select: { method: true, status: true, amountPaise: true, order: { select: { status: true } } } }),
  ]);
  const s: LedgerSummary = { collectedPaise: 0, codCollectedPaise: 0, codPendingPaise: 0, codPendingCount: 0, refundedPaise: 0, refundedCount: 0, failedCount: 0, byMethod: [] };
  const by = new Map<string, { count: number; paise: number }>();
  for (const p of all) {
    const live = p.order.status !== "CANCELLED";
    if (p.status === "SUCCESS" && live) s.collectedPaise += p.amountPaise;
    if (p.status === "COLLECTED") s.codCollectedPaise += p.amountPaise;
    if (p.status === "PENDING" && live) { s.codPendingPaise += p.amountPaise; s.codPendingCount++; }
    if (p.status === "REFUNDED") { s.refundedPaise += p.amountPaise; s.refundedCount++; }
    if (p.status === "FAILED") s.failedCount++;
    if (live && (p.status === "SUCCESS" || p.status === "COLLECTED")) { const m = by.get(p.method) ?? { count: 0, paise: 0 }; m.count++; m.paise += p.amountPaise; by.set(p.method, m); }
  }
  s.byMethod = [...by.entries()].map(([name, v]) => ({ name, ...v })).sort((a, b) => b.paise - a.paise);
  return {
    total, summary: s,
    rows: rows.map((p) => ({ paymentId: p.id, orderId: p.orderId, at: p.createdAt, customer: first(p.order.user.name), store: p.order.darkStore.name, method: p.method, provider: p.provider, status: p.status, amountPaise: p.amountPaise, last4: p.last4, txnId: p.fakeTxnId, orderStatus: p.order.status })),
  };
}

export async function gstReport(storeIds: number[], days: number): Promise<GstReport> {
  const { from, to } = range(days);
  const orders = await prisma.order.findMany({
    where: { darkStoreId: { in: storeIds }, status: { not: "CANCELLED" }, slotInstance: { date: { gte: from, lte: to } } },
    orderBy: { id: "asc" },
    include: { darkStore: { select: { name: true, gstin: true } }, user: { select: { name: true } }, slotInstance: { select: { date: true } }, items: { include: { productCut: { select: { product: { select: { category: true } } } } } } },
  });
  const cats = await categoryMap();
  const codes = new Map<string, GstCodeRow>();
  const invoices: InvoiceRow[] = [];
  const totals = { taxablePaise: 0, cgstPaise: 0, sgstPaise: 0, totalPaise: 0, orders: orders.length };
  for (const o of orders) {
    // The same grouping as the invoice: one line per product and cut.
    const groups = new Map<string, { description: string; category: CategoryKey; amountPaise: number }>();
    for (const i of o.items) {
      const key = `${i.productName}|${i.cutName}`;
      const g = groups.get(key) ?? { description: `${i.productName}, ${i.cutName}`, category: i.productCut.product.category as CategoryKey, amountPaise: 0 };
      g.amountPaise += i.linePaise;
      groups.set(key, g);
    }
    const b = gstBreakdown({ items: [...groups.values()].map((g) => ({ ...g, hsn: cats.get(g.category)?.hsn })), cleaningPaise: o.items.reduce((s, i) => s + i.cleaningFeePaise, 0), deliveryPaise: o.deliveryFeePaise, itemsPercent: o.gstItemsPercent, feesPercent: o.gstFeesPercent });
    for (const l of b.lines) {
      const label = l.code === SAC_DELIVERY ? "Delivery" : l.code === SAC_CLEANING ? "Clean and scale" : "Goods";
      const k = `${l.code}|${l.ratePercent}`;
      const r = codes.get(k) ?? { code: l.code, description: label, ratePercent: l.ratePercent, taxablePaise: 0, cgstPaise: 0, sgstPaise: 0, totalPaise: 0 };
      r.taxablePaise += l.taxablePaise; r.cgstPaise += l.cgstPaise; r.sgstPaise += l.sgstPaise; r.totalPaise += l.amountPaise;
      codes.set(k, r);
    }
    totals.taxablePaise += b.totals.taxablePaise; totals.cgstPaise += b.totals.cgstPaise; totals.sgstPaise += b.totals.sgstPaise; totals.totalPaise += b.totals.totalPaise;
    invoices.push({ orderId: o.id, date: o.slotInstance.date, store: o.darkStore.name, gstin: o.darkStore.gstin, customer: first(o.user.name), ...b.totals });
  }
  return { byCode: [...codes.values()].sort((a, b) => a.code.localeCompare(b.code)), invoices, totals };
}

/**
 * Gross margin by product: what goods sold for (cleaning and delivery fees are left out) against what the stock that filled those orders
 * cost. Each item's cost comes from the lots named in its stock movements. An item whose lot has no cost is counted apart (D-200).
 */
export async function marginReport(storeIds: number[], days: number): Promise<MarginReport> {
  const { from, to } = range(days);
  const items = await prisma.orderItem.findMany({
    where: { order: { darkStoreId: { in: storeIds }, status: { not: "CANCELLED" }, slotInstance: { date: { gte: from, lte: to } } } },
    select: { id: true, productName: true, orderedNetG: true, linePaise: true },
  });
  const moves = await prisma.stockMovement.findMany({ where: { orderItemId: { in: items.map((i) => i.id) }, type: { in: ["RESERVE", "CONSUME"] } }, select: { orderItemId: true, batchId: true, type: true, grams: true, batch: { select: { costPerKgPaise: true, costEstimated: true } } } });
  const byItem = new Map<number, typeof moves>();
  for (const m of moves) byItem.set(m.orderItemId!, [...(byItem.get(m.orderItemId!) ?? []), m]);
  const per = new Map<string, { kg: number; sales: number; cost: number }>();
  let counted = 0, unknown = 0, estimated = 0;
  for (const i of items) {
    const ms = byItem.get(i.id) ?? [];
    let cost = 0, known = ms.length > 0, est = false;
    for (const batchId of new Set(ms.map((m) => m.batchId))) {
      const mine = ms.filter((m) => m.batchId === batchId);
      const cpk = mine[0].batch.costPerKgPaise;
      if (cpk === null) { known = false; break; }
      if (mine[0].batch.costEstimated) est = true;
      const sum = (t: string) => mine.filter((m) => m.type === t).reduce((a, m) => a + m.grams, 0);
      cost += costOfGrams(Math.max(sum("RESERVE"), sum("CONSUME")), cpk);
    }
    if (!known) { unknown++; continue; }
    counted++; if (est) estimated++;
    const e = per.get(i.productName) ?? { kg: 0, sales: 0, cost: 0 };
    e.kg += i.orderedNetG / 1000; e.sales += i.linePaise; e.cost += cost; per.set(i.productName, e);
  }
  const rows = [...per.entries()].map(([name, v]) => ({ name, kg: v.kg, salesPaise: v.sales, costPaise: v.cost, marginPaise: v.sales - v.cost, marginPct: marginPct(v.sales, v.cost) })).sort((a, b) => b.marginPaise - a.marginPaise);
  const sales = rows.reduce((s, r) => s + r.salesPaise, 0), cost = rows.reduce((s, r) => s + r.costPaise, 0);
  return { rows, totals: { salesPaise: sales, costPaise: cost, marginPaise: sales - cost, marginPct: marginPct(sales, cost) }, itemsCounted: counted, unknownItems: unknown, estimatedShare: counted ? Math.round((estimated / counted) * 100) : 0 };
}
