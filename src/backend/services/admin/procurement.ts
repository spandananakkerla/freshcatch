import { prisma } from "@/backend/db/client";
import { AdminError } from "@/backend/services/admin/catalogue";
import { audit } from "@/backend/services/admin/audit";
import { auditChanges } from "@/shared/rules/audit-view";
import { CHILLED_MAX_C } from "@/shared/rules/receiving";
import { DEFAULT_TARGET_MARGIN_PCT, costPerNetKgPaise, cutMarginPct, priceForMargin, priceJump, priceStats, pricingStatus, reorderG, scoreBand, supplierScore } from "@/shared/rules/procurement";
import { cutLabel, type CategoryKey, type CutKey } from "@/shared/labels";
import { istToday } from "@/shared/rules/time";
import type { PriceHistory, PricingRow, ReorderRow, SupplierPerfRow } from "@/shared/types/procurement";

// Price history, reorder suggestions, pricing warnings and supplier performance (D-204). All of it is read from records the shop already
// keeps: lots and their costs, receipts, purchase orders, orders and the audit log. Nothing here changes any data except the target margin.

const dayLabel = (d: Date) => new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short" }).format(d);

/** What a product cost over time, by supplier, from real (not estimated) lots; plus how its selling price was changed. */
export async function getPriceHistory(storeIds: number[], productId: number, days: number): Promise<PriceHistory | null> {
  const product = await prisma.product.findUnique({ where: { id: productId }, select: { id: true, name: true } });
  if (!product) return null;
  const from = new Date(istToday().getTime() - (days - 1) * 86_400_000);
  const lots = await prisma.batch.findMany({ where: { productId, darkStoreId: { in: storeIds }, receivedOn: { gte: from }, costPerKgPaise: { not: null } }, orderBy: [{ receivedOn: "asc" }, { id: "asc" }], select: { receivedOn: true, supplier: true, costPerKgPaise: true, costEstimated: true, lotCode: true } });
  const real = lots.filter((l) => !l.costEstimated);
  const points = real.map((l) => ({ at: l.receivedOn, label: dayLabel(l.receivedOn), supplier: l.supplier ?? "No supplier", costPerKgPaise: l.costPerKgPaise as number, lotCode: l.lotCode }));
  const per = new Map<string, number[]>();
  for (const p of points) per.set(p.supplier, [...(per.get(p.supplier) ?? []), p.costPerKgPaise]);
  const bySupplier = [...per.entries()].map(([supplier, v]) => ({ supplier, ...priceStats(v)! })).map(({ supplier, count, min, max, avg, last }) => ({ supplier, count, min, max, avg, last })).sort((a, b) => b.count - a.count);
  const prices = points.map((p) => p.costPerKgPaise);
  const jump = prices.length >= 2 ? priceJump(prices[prices.length - 1], prices.slice(0, -1)) : null;
  const logs = await prisma.auditLog.findMany({ where: { entity: "Product", entityId: String(productId), action: { in: ["PRODUCT_UPDATE", "PRODUCT_CREATE"] } }, orderBy: { id: "desc" }, take: 40 });
  const selling = logs.flatMap((l) => auditChanges(l.before, l.after).filter((c) => /Price per kg$/.test(c.field)).map((c) => ({ at: l.at, actor: l.actor, cut: c.field.replace(/^cuts › /, "").replace(/ › Price per kg$/, ""), fromPaise: c.from ? Math.round(Number(c.from.replace(/[₹,]/g, "")) * 100) : null, toPaise: c.to ? Math.round(Number(c.to.replace(/[₹,]/g, "")) * 100) : null })));
  return { product, points, bySupplier, jump, estimatedLots: lots.length - real.length, selling };
}

/** What to order for tomorrow, per product, for one store. */
export async function getReorder(storeId: number): Promise<ReorderRow[]> {
  const today = istToday();
  const from = new Date(today.getTime() - 13 * 86_400_000), tomorrow = new Date(today.getTime() + 86_400_000);
  const [products, sold, booked, moves, pos, lots] = await Promise.all([
    prisma.product.findMany({ where: { active: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.orderItem.findMany({ where: { order: { darkStoreId: storeId, status: { not: "CANCELLED" }, slotInstance: { date: { gte: from, lte: today } } } }, select: { reservedGrossG: true, productCut: { select: { productId: true } } } }),
    prisma.orderItem.findMany({ where: { order: { darkStoreId: storeId, status: { not: "CANCELLED" }, slotInstance: { date: tomorrow } } }, select: { reservedGrossG: true, productCut: { select: { productId: true } } } }),
    prisma.stockMovement.findMany({ where: { at: { gte: from }, type: { in: ["WASTE", "RECEIVE"] }, batch: { darkStoreId: storeId } }, select: { type: true, grams: true, batch: { select: { productId: true } } } }),
    prisma.purchaseOrderLine.findMany({ where: { purchaseOrder: { darkStoreId: storeId, status: { in: ["ORDERED", "PART_RECEIVED"] } } }, select: { productId: true, orderedG: true, receivedG: true } }),
    prisma.batch.findMany({ where: { darkStoreId: storeId, costPerKgPaise: { not: null } }, orderBy: { id: "desc" }, take: 400, select: { productId: true, costPerKgPaise: true, costEstimated: true } }),
  ]);
  const sum = <T,>(rows: T[], id: (r: T) => number, g: (r: T) => number) => { const m = new Map<number, number>(); for (const r of rows) m.set(id(r), (m.get(id(r)) ?? 0) + g(r)); return m; };
  const soldM = sum(sold, (r) => r.productCut.productId, (r) => r.reservedGrossG), bookedM = sum(booked, (r) => r.productCut.productId, (r) => r.reservedGrossG);
  const wasteM = sum(moves.filter((m) => m.type === "WASTE"), (r) => r.batch.productId, (r) => r.grams), recvM = sum(moves.filter((m) => m.type === "RECEIVE"), (r) => r.batch.productId, (r) => r.grams);
  const poM = sum(pos, (r) => r.productId, (r) => Math.max(0, r.orderedG - r.receivedG));
  return products.map((p) => {
    const avgDailyG = Math.round((soldM.get(p.id) ?? 0) / 14), bookedTomorrowG = bookedM.get(p.id) ?? 0, received = recvM.get(p.id) ?? 0;
    const wastePct = received > 0 ? (wasteM.get(p.id) ?? 0) / received : 0, openPoG = poM.get(p.id) ?? 0;
    const real = lots.find((l) => l.productId === p.id && !l.costEstimated), any = real ?? lots.find((l) => l.productId === p.id);
    return { productId: p.id, name: p.name, avgDailyG, bookedTomorrowG, wastePct: Math.round(wastePct * 1000) / 1000, openPoG, suggestedG: reorderG({ avgDailyG, bookedTomorrowG, wastePct, openPoG }), lastCostPerKgPaise: any?.costPerKgPaise ?? null, estimatedCost: !!any && !real };
  }).sort((a, b) => b.suggestedG - a.suggestedG || a.name.localeCompare(b.name));
}

export async function getTargetMargin(): Promise<number> {
  const row = await prisma.appSetting.findUnique({ where: { key: "target_margin_pct" } });
  return typeof row?.value === "number" && row.value >= 0 && row.value < 95 ? row.value : DEFAULT_TARGET_MARGIN_PCT;
}

export async function setTargetMargin(actor: { email: string }, pct: number): Promise<void> {
  if (!Number.isInteger(pct) || pct < 0 || pct > 90) throw new AdminError("The target margin is a whole number from 0 to 90 percent.");
  const before = await getTargetMargin();
  await prisma.$transaction(async (tx) => {
    await tx.appSetting.upsert({ where: { key: "target_margin_pct" }, update: { value: pct }, create: { key: "target_margin_pct", value: pct } });
    await audit(tx, actor.email, "SETTINGS_UPDATE", "AppSetting", "target_margin_pct", { targetMarginPct: before }, { targetMarginPct: pct });
  });
}

/** Every active cut with its price, what it costs, and whether the margin reaches the target. The cost is the latest real lot cost, else the latest estimate. */
export async function getPricing(storeIds: number[]): Promise<{ rows: PricingRow[]; target: number }> {
  const [target, cuts, lots, cats] = await Promise.all([
    getTargetMargin(),
    prisma.productCut.findMany({ where: { active: true, product: { active: true } }, include: { product: { select: { id: true, name: true, category: true } } }, orderBy: [{ product: { name: "asc" } }, { pricePerKgPaise: "asc" }] }),
    prisma.batch.findMany({ where: { darkStoreId: { in: storeIds }, costPerKgPaise: { not: null } }, orderBy: { id: "desc" }, take: 600, select: { productId: true, costPerKgPaise: true, costEstimated: true } }),
    Promise.resolve(null),
  ]);
  void cats;
  return { target, rows: cuts.map((c) => {
    const real = lots.find((l) => l.productId === c.product.id && !l.costEstimated), any = real ?? lots.find((l) => l.productId === c.product.id);
    const costNet = any?.costPerKgPaise != null ? costPerNetKgPaise(any.costPerKgPaise, c.yieldPercent) : null;
    const margin = costNet === null ? null : cutMarginPct(c.pricePerKgPaise, costNet);
    return { cutId: c.id, productId: c.product.id, product: c.product.name, cut: cutLabel(c.product.category as CategoryKey, c.cut as CutKey), pricePerKgPaise: c.pricePerKgPaise, yieldPercent: c.yieldPercent, costNetPaise: costNet, costEstimated: !!any && !real, marginPct: margin, status: margin === null ? "UNKNOWN" : pricingStatus(margin, target), suggestedPaise: costNet === null ? null : priceForMargin(costNet, target) };
  }).sort((a, b) => (a.marginPct ?? 999) - (b.marginPct ?? 999)) };
}

/** How each supplier did over the period: quality, temperature, punctuality, price movement and the waste from its lots. */
export async function getSupplierPerformance(storeIds: number[], days: number): Promise<SupplierPerfRow[]> {
  const from = new Date(istToday().getTime() - (days - 1) * 86_400_000);
  const [suppliers, receipts] = await Promise.all([
    prisma.supplier.findMany({ orderBy: { name: "asc" } }),
    prisma.receipt.findMany({ where: { darkStoreId: { in: storeIds }, receivedAt: { gte: from }, supplierId: { not: null } }, orderBy: { id: "asc" } }),
  ]);
  const lineIds = [...new Set(receipts.map((r) => r.purchaseOrderLineId).filter((x): x is number => x !== null))];
  const lines = await prisma.purchaseOrderLine.findMany({ where: { id: { in: lineIds } }, select: { id: true, purchaseOrder: { select: { expectedOn: true } } } });
  const expected = new Map(lines.map((l) => [l.id, l.purchaseOrder.expectedOn]));
  const batchIds = receipts.map((r) => r.batchId).filter((x): x is number => x !== null);
  const wastes = await prisma.stockMovement.groupBy({ by: ["batchId"], where: { type: "WASTE", batchId: { in: batchIds } }, _sum: { grams: true } });
  const wasteByBatch = new Map(wastes.map((w) => [w.batchId, w._sum.grams ?? 0]));
  const lotCost = new Map((await prisma.batch.findMany({ where: { id: { in: batchIds } }, select: { id: true, costPerKgPaise: true, costEstimated: true } })).map((b) => [b.id, b]));
  return suppliers.map((s) => {
    const mine = receipts.filter((r) => r.supplierId === s.id);
    const temps = mine.map((r) => r.tempC).filter((t): t is number => t !== null);
    let onTime = 0, late = 0;
    for (const r of mine) { const exp = r.purchaseOrderLineId ? expected.get(r.purchaseOrderLineId) : null; if (!exp) continue; const day = new Date(new Date(r.receivedAt.getTime() + 5.5 * 3600e3).toISOString().slice(0, 10) + "T00:00:00Z"); if (day <= exp) onTime++; else late++; }
    const costs = mine.map((r) => (r.batchId ? lotCost.get(r.batchId) : null)).filter((b) => b && b.costPerKgPaise !== null && !b.costEstimated).map((b) => b!.costPerKgPaise as number);
    const change = costs.length >= 2 ? priceJump(costs[costs.length - 1], costs.slice(0, -1), 10)?.pct ?? null : null;
    const facts = { deliveries: mine.length, weighedG: mine.reduce((a, r) => a + r.weighedG, 0), rejectedG: mine.reduce((a, r) => a + r.rejectedG, 0), warmDeliveries: mine.filter((r) => r.tempC !== null && r.tempC > CHILLED_MAX_C).length, onTime: onTime + late > 0 ? onTime : null, late: onTime + late > 0 ? late : null };
    const score = supplierScore(facts);
    return { id: s.id, name: s.name, active: s.active, deliveries: facts.deliveries, weighedG: facts.weighedG, rejectedG: facts.rejectedG, warmDeliveries: facts.warmDeliveries, avgTempC: temps.length ? Math.round((temps.reduce((a, b) => a + b, 0) / temps.length) * 10) / 10 : null, onTime, late, priceChangePct: change, wasteG: mine.reduce((a, r) => a + (r.batchId ? wasteByBatch.get(r.batchId) ?? 0 : 0), 0), score, band: scoreBand(score) };
  }).sort((a, b) => (b.score ?? -1) - (a.score ?? -1) || b.deliveries - a.deliveries);
}
