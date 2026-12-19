import { prisma } from "@/backend/db/client";
import { audit } from "@/backend/services/admin/audit";
import { AdminError } from "@/backend/services/admin/catalogue";
import { setOrderStatus } from "@/backend/services/admin/orders";
import { slotLabel } from "@/shared/rules/slots";
import { istToday } from "@/shared/rules/time";
import { creditForPack } from "@/shared/rules/weights";
import type { PackingOrder } from "@/shared/types/packing";

// The packing board (D-197). The butcher weighs every item as it goes into the bag. The price is fixed at checkout: packing more than
// ordered is never charged, and packing below the allowed band (2% under) gives a credit for the shortfall, as a ledger entry (D-009).
export const UNDER_PCT = 2;
const shortName = (full: string) => full.trim().split(/\s+/)[0] ?? "Customer";

export async function getPackingBoard(storeId: number): Promise<PackingOrder[]> {
  const orders = await prisma.order.findMany({
    where: { darkStoreId: storeId, status: { in: ["CONFIRMED", "PACKING", "PACKED"] }, slotInstance: { date: istToday() } },
    orderBy: [{ slotInstance: { template: { startTime: "asc" } } }, { id: "asc" }],
    include: { user: { select: { name: true } }, items: { orderBy: { id: "asc" } }, slotInstance: { include: { template: true } } },
  });
  return orders.map((o) => ({
    id: o.id, status: o.status as PackingOrder["status"], customer: shortName(o.user.name), needsAttention: o.needsAttention,
    slotLabel: slotLabel(o.slotInstance.template.startTime, o.slotInstance.template.endTime), slotStart: o.slotInstance.template.startTime,
    items: o.items.map((i) => ({ id: i.id, productName: i.productName, cutName: i.cutName, orderedNetG: i.orderedNetG, pricePerKgPaise: i.pricePerKgPaise, packedNetG: i.packedNetG, creditPaise: i.creditPaise })),
  }));
}

export async function startPacking(actor: { id: number; email: string }, storeIds: number[], orderId: number): Promise<void> {
  await setOrderStatus(storeIds, orderId, "PACKING", "Cutting and packing started.", actor);
}

/** Saves the weight of every item and moves the order to Packed. Every item must be weighed. */
export async function packOrder(actor: { id: number; email: string }, storeIds: number[], orderId: number, weights: Array<{ itemId: number; packedNetG: number }>): Promise<{ creditPaise: number }> {
  const credit = await prisma.$transaction(async (tx) => {
    const o = await tx.order.findFirst({ where: { id: orderId, darkStoreId: { in: storeIds } }, include: { items: true } });
    if (!o) throw new AdminError("Order not found in this store.", 404);
    if (o.status !== "PACKING") throw new AdminError("Start packing this order first.", 409);
    const byId = new Map(weights.map((w) => [w.itemId, w.packedNetG]));
    if (o.items.some((i) => !byId.has(i.id)) || byId.size !== o.items.length) throw new AdminError("Weigh every item of the order.");
    let total = 0;
    await tx.credit.deleteMany({ where: { orderId, reason: "UNDER_PACK" } });
    for (const i of o.items) {
      const w = byId.get(i.id)!;
      if (!Number.isInteger(w) || w < 20 || w > i.orderedNetG * 2) throw new AdminError(`Check the weight of ${i.productName}: it should be a whole number of grams, near ${i.orderedNetG} g.`);
      const credit = creditForPack(i.pricePerKgPaise, i.orderedNetG, w, UNDER_PCT);
      total += credit;
      await tx.orderItem.update({ where: { id: i.id }, data: { packedNetG: w, creditPaise: credit } });
      if (credit > 0) await tx.credit.create({ data: { orderId, orderItemId: i.id, amountPaise: credit, reason: "UNDER_PACK" } });
    }
    await audit(tx, actor.email, "ORDER_PACKED", "Order", orderId, undefined, { items: o.items.length, creditPaise: total });
    return total;
  });
  await setOrderStatus(storeIds, orderId, "PACKED", undefined, actor);
  return { creditPaise: credit };
}
