import { prisma } from "@/backend/db/client";
import type { LotTrace, OrderTrace, TraceLot } from "@/shared/types/traceability";

// Where an order's meat and fish came from, and who received a lot (D-199). Built from the stock movements: every order reserves its
// grams from named batches, so the link between a lot and its orders is a written record, not a guess.

const first = (name: string) => name.trim().split(/\s+/)[0] ?? "Customer";
/** Grams an item took from a lot: it reserves the stock and later uses the same grams, so the larger of the two is the amount (never both). */
function grams(moves: Array<{ type: string; grams: number }>): number {
  const sum = (t: string) => moves.filter((m) => m.type === t).reduce((a, m) => a + m.grams, 0);
  return Math.max(sum("RESERVE"), sum("CONSUME"));
}

const lotOf = (b: { id: number; lotCode: string | null; origin: string | null; supplier: string | null; landedAt: Date | null; receivedOn: Date; product: { name: string } }, grams: number): TraceLot => ({ batchId: b.id, lotCode: b.lotCode, productName: b.product.name, origin: b.origin, supplier: b.supplier, landedAt: b.landedAt, receivedOn: b.receivedOn, grams });

/** The lots behind every item of an order of one of the admin's stores, or null when there is no such order. */
export async function traceOrder(storeIds: number[], orderId: number): Promise<OrderTrace | null> {
  const o = await prisma.order.findFirst({ where: { id: orderId, darkStoreId: { in: storeIds } }, include: { user: { select: { name: true } }, darkStore: { select: { name: true } }, slotInstance: { select: { date: true } }, items: { orderBy: { id: "asc" } } } });
  if (!o) return null;
  const moves = await prisma.stockMovement.findMany({ where: { orderItemId: { in: o.items.map((i) => i.id) }, type: { in: ["RESERVE", "CONSUME"] } }, include: { batch: { include: { product: { select: { name: true } } } } } });
  return {
    orderId: o.id, status: o.status, customer: first(o.user.name), store: o.darkStore.name, slotDay: o.slotInstance.date,
    items: o.items.map((i) => {
      const mine = moves.filter((x) => x.orderItemId === i.id);
      const per = new Map<number, TraceLot>();
      for (const batchId of new Set(mine.map((m) => m.batchId))) { const of = mine.filter((m) => m.batchId === batchId); per.set(batchId, lotOf(of[0].batch, grams(of))); }
      return { itemId: i.id, productName: i.productName, cutName: i.cutName, orderedNetG: i.orderedNetG, packedNetG: i.packedNetG, lots: [...per.values()] };
    }),
  };
}

/** Lots whose code contains the text, in the admin's stores, with every order that took stock from them. */
export async function traceLots(storeIds: number[], text: string): Promise<LotTrace[]> {
  const batches = await prisma.batch.findMany({ where: { darkStoreId: { in: storeIds }, lotCode: { contains: text, mode: "insensitive" } }, orderBy: { id: "desc" }, take: 6, include: { product: { select: { name: true } }, darkStore: { select: { name: true } } } });
  const out: LotTrace[] = [];
  for (const b of batches) {
    const moves = await prisma.stockMovement.findMany({ where: { batchId: b.id, type: { in: ["RESERVE", "CONSUME"] }, orderItemId: { not: null } } });
    const items = await prisma.orderItem.findMany({ where: { id: { in: moves.map((m) => m.orderItemId!) } }, select: { id: true, orderId: true, order: { select: { status: true, user: { select: { name: true } }, slotInstance: { select: { date: true } } } } } });
    const byOrder = new Map<number, { orderId: number; status: string; customer: string; slotDay: Date; grams: number }>();
    for (const it of items) {
      const g = grams(moves.filter((m) => m.orderItemId === it.id));
      const e = byOrder.get(it.orderId);
      if (e) e.grams += g; else byOrder.set(it.orderId, { orderId: it.orderId, status: it.order.status, customer: first(it.order.user.name), slotDay: it.order.slotInstance.date, grams: g });
    }
    const orders = [...byOrder.values()].sort((a, c) => c.orderId - a.orderId);
    out.push({ lot: { ...lotOf(b, 0), grossReceived: b.grossReceived, onHandG: b.onHandG, reservedG: b.reservedG, store: b.darkStore.name, expiresOn: b.expiresOn }, orders, usedG: orders.reduce((s, o) => s + o.grams, 0) });
  }
  return out;
}
