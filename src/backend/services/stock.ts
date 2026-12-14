import type { prisma } from "@/backend/db/client";

export type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

export class StockShortError extends Error {}

/** Takes `grossG` of a product from the oldest batches first. Returns what was taken from each batch. */
export async function reserveStock(tx: Tx, storeId: number, productId: number, grossG: number, today: Date): Promise<{ batchId: number; grams: number }[]> {
  const batches = await tx.batch.findMany({
    where: { darkStoreId: storeId, productId, expiresOn: { gte: today } },
    orderBy: [{ expiresOn: "asc" }, { id: "asc" }],
  });
  let remaining = grossG;
  const taken: { batchId: number; grams: number }[] = [];
  for (const b of batches) {
    if (remaining <= 0) break;
    const free = b.onHandG - b.reservedG;
    if (free <= 0) continue;
    const take = Math.min(free, remaining);
    // Conditional update: succeeds only if the stock is still free, so two buyers can never reserve the same grams.
    const n = await tx.$executeRaw`UPDATE "Batch" SET "reservedG" = "reservedG" + ${take} WHERE "id" = ${b.id} AND "onHandG" - "reservedG" >= ${take}`;
    if (n === 1) {
      taken.push({ batchId: b.id, grams: take });
      remaining -= take;
    }
  }
  if (remaining > 0) throw new StockShortError("not enough stock");
  return taken;
}

/**
 * Reserves stock for orders that were placed for a day whose stock had not arrived yet (D-075). Run when that day's
 * stock is created. An order that cannot be covered is flagged for the team instead of failing silently.
 */
export async function allocateScheduledOrders(tx: Tx, storeId: number, today: Date): Promise<void> {
  const orders = await tx.order.findMany({
    where: { darkStoreId: storeId, stockPending: true, status: { not: "CANCELLED" }, slotInstance: { date: { lte: today } } },
    include: { items: { include: { productCut: { select: { productId: true } } } } },
    orderBy: { id: "asc" },
  });
  for (const o of orders) {
    const sp = `alloc_${o.id}`;
    await tx.$executeRawUnsafe(`SAVEPOINT ${sp}`);
    try {
      for (const item of o.items) {
        const taken = await reserveStock(tx, storeId, item.productCut.productId, item.reservedGrossG, today);
        await tx.stockMovement.createMany({
          data: taken.map((t) => ({ batchId: t.batchId, type: "RESERVE" as const, grams: t.grams, reason: `Scheduled order #${o.id}`, orderItemId: item.id })),
        });
      }
      await tx.order.update({ where: { id: o.id }, data: { stockPending: false } });
      await tx.$executeRawUnsafe(`RELEASE SAVEPOINT ${sp}`);
    } catch (e) {
      if (!(e instanceof StockShortError)) throw e;
      await tx.$executeRawUnsafe(`ROLLBACK TO SAVEPOINT ${sp}`);
      await tx.order.update({ where: { id: o.id }, data: { stockPending: false, needsAttention: true } });
      await tx.orderEvent.create({ data: { orderId: o.id, status: o.status, source: "SYSTEM", note: "Stock was short for this scheduled order. The store will contact you." } });
    }
  }
}

/** Grams of each product that scheduled orders for `day` or earlier still need (used to plan the day's stock). */
export async function scheduledDemand(tx: Tx, storeId: number, day: Date): Promise<Map<number, number>> {
  const items = await tx.orderItem.findMany({
    where: { order: { darkStoreId: storeId, stockPending: true, status: { not: "CANCELLED" }, slotInstance: { date: { lte: day } } } },
    select: { reservedGrossG: true, productCut: { select: { productId: true } } },
  });
  const m = new Map<number, number>();
  for (const i of items) m.set(i.productCut.productId, (m.get(i.productCut.productId) ?? 0) + i.reservedGrossG);
  return m;
}

async function reservedMovements(tx: Tx, orderId: number) {
  const itemIds = (await tx.orderItem.findMany({ where: { orderId }, select: { id: true } })).map((i) => i.id);
  return tx.stockMovement.findMany({ where: { type: "RESERVE", orderItemId: { in: itemIds } } });
}

/** The order left the shelf (delivered): take its reserved grams off both the on-hand and the reserved counts. */
export async function consumeOrderStock(tx: Tx, orderId: number): Promise<void> {
  for (const m of await reservedMovements(tx, orderId)) {
    await tx.batch.update({ where: { id: m.batchId }, data: { onHandG: { decrement: m.grams }, reservedG: { decrement: m.grams } } });
    await tx.stockMovement.create({ data: { batchId: m.batchId, type: "CONSUME", grams: m.grams, reason: `Delivered, order #${orderId}`, orderItemId: m.orderItemId } });
  }
}

/** The order was cancelled before delivery: give its reserved grams back to the shelf. */
export async function releaseOrderStock(tx: Tx, orderId: number, byUserId?: number): Promise<void> {
  for (const m of await reservedMovements(tx, orderId)) {
    await tx.batch.update({ where: { id: m.batchId }, data: { reservedG: { decrement: m.grams } } });
    await tx.stockMovement.create({ data: { batchId: m.batchId, type: "RELEASE", grams: m.grams, reason: `Cancelled, order #${orderId}`, orderItemId: m.orderItemId, byUserId } });
  }
}
