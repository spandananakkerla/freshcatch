import { formatWeight } from "@/shared/format";
import { prisma } from "@/backend/db/client";
import { AdminError } from "@/backend/services/admin/catalogue";
import { audit } from "@/backend/services/admin/audit";
import { allocateScheduledOrders, type Tx } from "@/backend/services/stock";
import { categoryLabel, type CategoryKey } from "@/shared/labels";
import { categoryMap } from "@/backend/services/categories";
import { landingClockFor } from "@/shared/rules/landing-times";
import { costOfGrams } from "@/shared/rules/cost";
import { istToday } from "@/shared/rules/time";
import { maxNetFromGross } from "@/shared/rules/weights";
import type { AdminStockRow } from "@/shared/types/admin";

/** Today's stock for one store, product by product, plus what scheduled orders will need (planning). */
export async function getStockOverview(storeId: number, showCost = false): Promise<AdminStockRow[]> {
  const today = istToday();
  const [store, products, batches, demandItems, lastOrigins] = await Promise.all([
    prisma.darkStore.findUniqueOrThrow({ where: { id: storeId }, select: { dailyStockTemplate: true } }),
    prisma.product.findMany({ where: { active: true }, orderBy: [{ category: "asc" }, { name: "asc" }], include: { cuts: { where: { active: true }, select: { yieldPercent: true } } } }),
    prisma.batch.findMany({ where: { darkStoreId: storeId, expiresOn: { gte: today } }, orderBy: { id: "asc" } }),
    prisma.orderItem.findMany({
      where: { order: { darkStoreId: storeId, stockPending: true, status: { not: "CANCELLED" }, slotInstance: { date: { gt: today } } } },
      select: { reservedGrossG: true, productCut: { select: { productId: true } } },
    }),
    prisma.batch.findMany({ where: { darkStoreId: storeId, origin: { not: null } }, orderBy: { id: "desc" }, distinct: ["productId"], select: { productId: true, origin: true } }),
  ]);
  const template = (store.dailyStockTemplate ?? {}) as Record<string, number>;
  const cats = await categoryMap(true);
  const demand = new Map<number, number>();
  for (const i of demandItems) demand.set(i.productCut.productId, (demand.get(i.productCut.productId) ?? 0) + i.reservedGrossG);

  return products.map((p) => {
    const mine = batches.filter((b) => b.productId === p.id);
    const onHandG = mine.reduce((s, b) => s + b.onHandG, 0);
    const reservedG = mine.reduce((s, b) => s + b.reservedG, 0);
    return {
      productId: p.id, name: p.name, category: p.category as CategoryKey, categoryName: cats.get(p.category)?.name ?? categoryLabel(p.category), onHandG, reservedG, freeG: onHandG - reservedG,
      boardNetG: maxNetFromGross(Math.max(0, onHandG - reservedG), Math.max(1, ...p.cuts.map((c) => c.yieldPercent))), // same rule as the Catch Board
      usualLandingTime: landingClockFor(p), lastOrigin: lastOrigins.find((o) => o.productId === p.id)?.origin ?? null, tomorrowDemandG: demand.get(p.id) ?? 0, targetG: template[p.slug] ?? null,
      lastCostPerKgPaise: showCost ? ([...mine].reverse().find((b) => b.costPerKgPaise !== null && !b.costEstimated)?.costPerKgPaise ?? null) : null,
      stockValuePaise: showCost ? mine.reduce((s, b) => s + (b.costPerKgPaise === null ? 0 : costOfGrams(b.onHandG, b.costPerKgPaise)), 0) : null,
      batches: mine.map((b) => ({ id: b.id, origin: b.origin, supplier: b.supplier, landedAt: b.landedAt, grossReceived: b.grossReceived, onHandG: b.onHandG, reservedG: b.reservedG, costPerKgPaise: showCost ? b.costPerKgPaise : null, costEstimated: showCost && b.costEstimated })),
    };
  });
}

/** Records today's fresh stock for a product. Fresh stock expires at the end of the day (D-042). */
export async function receiveStock(storeId: number, input: { productId: number; grams: number; origin?: string; supplier?: string; landedTime?: string; costPerKgPaise?: number }, actor: { id: number; email: string }, after?: (tx: Tx, batchId: number) => Promise<void>): Promise<{ batchId: number }> {
  const product = await prisma.product.findUnique({ where: { id: input.productId } });
  if (!product || !product.active) throw new AdminError("Choose an active product.");
  const today = istToday();
  const day = today.toISOString().slice(0, 10);
  // When it landed: the time the admin gave (the product's usual time by default). Stock cannot have landed in the future, so a time that has not come yet is recorded as now.
  const now = new Date();
  const given = input.landedTime ? new Date(`${day}T${input.landedTime}:00+05:30`) : now;
  const landedAt = given > now ? now : given;
  const batchId = await prisma.$transaction(async (tx) => {
    const n = await tx.batch.count({ where: { darkStoreId: storeId, productId: product.id, receivedOn: today } });
    const batch = await tx.batch.create({
      data: {
        darkStoreId: storeId, productId: product.id, receivedOn: today, expiresOn: today,
        grossReceived: input.grams, onHandG: input.grams,
        supplier: input.supplier || null, origin: input.origin || null, landedAt,
        costPerKgPaise: input.costPerKgPaise ?? null, costEstimated: false, // a cost typed by an admin is a real one (D-200)
        lotCode: `ADM-${day}-${product.slug}-${n + 1}`,
      },
    });
    await tx.stockMovement.create({ data: { batchId: batch.id, type: "RECEIVE", grams: input.grams, reason: "Stock entered by admin", byUserId: actor.id } });
    // Orders that were scheduled for today and are waiting for stock take it now.
    await allocateScheduledOrders(tx, storeId, today);
    await audit(tx, actor.email, "STOCK_RECEIVE", "Batch", batch.id, undefined, { storeId, productId: product.id, grams: input.grams, costPerKgPaise: input.costPerKgPaise ?? null });
    if (after) await after(tx, batch.id); // runs in the same step, so a receipt and its lot cannot get out of step (D-201)
    return batch.id;
  });
  return { batchId };
}

type Adjust =
  | { mode: "WASTE"; batchId: number; grams: number; reason: string }
  | { mode: "CORRECT"; batchId: number; newOnHandG: number; reason: string };

/** Removes spoiled or unsold stock (a "write-off"), or corrects a count. Never takes stock that is reserved for an order. */
export async function adjustBatch(storeId: number, input: Adjust, actor: { id: number; email: string }): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const b = await tx.batch.findFirst({ where: { id: input.batchId, darkStoreId: storeId } }); // the store check is the access check
    if (!b) throw new AdminError("Batch not found in this store.", 404);
    if (input.mode === "WASTE") {
      const n = await tx.$executeRaw`UPDATE "Batch" SET "onHandG" = "onHandG" - ${input.grams} WHERE "id" = ${b.id} AND "onHandG" - "reservedG" >= ${input.grams}`;
      if (n !== 1) throw new AdminError(`Only ${formatWeight(Math.max(0, b.onHandG - b.reservedG))} can be removed. The rest is reserved for orders that are still to be delivered.`, 409);
      await tx.stockMovement.create({ data: { batchId: b.id, type: "WASTE", grams: input.grams, reason: input.reason, byUserId: actor.id } });
      await audit(tx, actor.email, "STOCK_WASTE", "Batch", b.id, { onHandG: b.onHandG }, { written_off_g: input.grams, reason: input.reason });
    } else {
      if (input.newOnHandG < b.reservedG) throw new AdminError(`The count cannot be below ${formatWeight(b.reservedG)}, which is reserved for orders that are still to be delivered.`, 409);
      const delta = input.newOnHandG - b.onHandG;
      if (delta === 0) throw new AdminError("That is the same as the current count.");
      const n = await tx.$executeRaw`UPDATE "Batch" SET "onHandG" = ${input.newOnHandG} WHERE "id" = ${b.id} AND "reservedG" <= ${input.newOnHandG}`;
      if (n !== 1) throw new AdminError("The stock changed. Please reload and try again.", 409);
      await tx.stockMovement.create({ data: { batchId: b.id, type: "ADJUST", grams: Math.abs(delta), reason: `Count corrected ${delta > 0 ? "up" : "down"}: ${input.reason}`, byUserId: actor.id } });
      await audit(tx, actor.email, "STOCK_CORRECT", "Batch", b.id, { onHandG: b.onHandG }, { onHandG: input.newOnHandG, reason: input.reason });
    }
  });
}
