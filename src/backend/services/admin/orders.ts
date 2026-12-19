import { prisma } from "@/backend/db/client";
import { categoryMap } from "@/backend/services/categories";
import { maskAddress, maskEmail, maskPhone } from "@/shared/rules/mask";
import { audit } from "@/backend/services/admin/audit";
import { AdminError } from "@/backend/services/admin/catalogue";
import { orderDetailInclude, toOrderDetail } from "@/backend/services/orders";
import { consumeOrderStock, releaseOrderStock } from "@/backend/services/stock";
import type { OrderStatusKey } from "@/shared/order-labels";
import { slotLabel } from "@/shared/rules/slots";
import { addDays, istToday } from "@/shared/rules/time";
import type { AdminOrderDetail, AdminOrderRow } from "@/shared/types/admin";

const FLOW: OrderStatusKey[] = ["PLACED", "CONFIRMED", "PACKING", "PACKED", "OUT_FOR_DELIVERY", "DELIVERED"];

export type OrderFilter = { status?: OrderStatusKey; day?: "today" | "tomorrow" | "all" };

/** Orders of the given stores (the ones the admin is assigned to), newest first, with the total that match. The stores are part of every query, so an admin cannot see another store's orders. */
export async function listAdminOrders(storeIds: number[], f: OrderFilter, limit: number): Promise<{ rows: AdminOrderRow[]; total: number }> {
  const today = istToday();
  const date = f.day === "today" ? today : f.day === "tomorrow" ? addDays(today, 1) : undefined;
  const where = { darkStoreId: { in: storeIds }, ...(f.status ? { status: f.status } : {}), ...(date ? { slotInstance: { date } } : {}) };
  const [total, rows] = await Promise.all([prisma.order.count({ where }), prisma.order.findMany({
    where,
    orderBy: { id: "desc" },
    take: limit,
    include: { darkStore: { select: { name: true } }, user: { select: { name: true } }, slotInstance: { include: { template: true } }, _count: { select: { items: true } } },
  })]);
  return { total, rows: rows.map((o) => ({
    id: o.id, storeName: o.darkStore.name, createdAt: o.createdAt, customer: o.user.name, status: o.status as OrderStatusKey,
    slotLabel: slotLabel(o.slotInstance.template.startTime, o.slotInstance.template.endTime), slotDate: o.slotInstance.date,
    totalPaise: o.totalPaise, packs: o._count.items, scheduled: o.stockPending, needsAttention: o.needsAttention,
  })) };
}

function nextStep(status: OrderStatusKey): OrderStatusKey | null {
  const i = FLOW.indexOf(status);
  return i >= 0 && i < FLOW.length - 1 ? FLOW[i + 1] : null;
}

export async function getAdminOrder(storeIds: number[], orderId: number, full = true): Promise<AdminOrderDetail | null> {
  const o = await prisma.order.findFirst({ where: { id: orderId, darkStoreId: { in: storeIds } }, include: { ...orderDetailInclude, user: { select: { name: true, email: true, phone: true } } } });
  if (!o) return null;
  const detail = toOrderDetail(o, await categoryMap());
  const next = nextStep(detail.status);
  const waiting = o.stockPending && next && FLOW.indexOf(next) > FLOW.indexOf("CONFIRMED");
  return {
    ...detail,
    // Without "customers.contacts" the contact details are partly hidden before they leave the server (D-193).
    address: full ? detail.address : { ...detail.address, line1: maskAddress(detail.address.line1), phone: detail.address.phone ? maskPhone(detail.address.phone) : null },
    customer: full ? o.user : { name: o.user.name, email: maskEmail(o.user.email), phone: o.user.phone ? maskPhone(o.user.phone) : null },
    stockPending: o.stockPending,
    slotDay: o.slotInstance.date,
    nextStatus: next,
    nextBlockedReason: waiting ? "This order is scheduled for a later day and has no stock yet. Its stock is taken when that day's stock is entered." : null,
    canCancel: detail.status !== "DELIVERED" && detail.status !== "CANCELLED",
  };
}

/** Moves an order one step forward, or cancels it. Stock, slot place and payment follow the change in one transaction. */
export async function setOrderStatus(storeIds: number[], orderId: number, to: OrderStatusKey, note: string | undefined, actor: { id: number; email: string }): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const o = await tx.order.findFirst({ where: { id: orderId, darkStoreId: { in: storeIds } }, include: { payments: true } });
    if (!o) throw new AdminError("Order not found in this store.", 404);
    const from = o.status as OrderStatusKey;
    if (from === "DELIVERED" || from === "CANCELLED") throw new AdminError(`This order is already ${from === "DELIVERED" ? "delivered" : "cancelled"}.`, 409);

    if (to === "CANCELLED") {
      if (!note || note.trim().length < 3) throw new AdminError("Give a reason for cancelling.");
    } else {
      if (nextStep(from) !== to) throw new AdminError("An order moves one step at a time.", 409);
      if (o.stockPending && FLOW.indexOf(to) > FLOW.indexOf("CONFIRMED")) throw new AdminError("This order has no stock yet. Enter that day's stock first.", 409);
    }

    // Only one request can make this change: the status must still be what the admin saw.
    const moved = await tx.order.updateMany({ where: { id: orderId, status: from as never }, data: { status: to as never } });
    if (moved.count !== 1) throw new AdminError("The order just changed. Please reload.", 409);

    if (to === "DELIVERED") {
      await consumeOrderStock(tx, orderId);
      await tx.payment.updateMany({ where: { orderId, method: "COD", status: "PENDING" }, data: { status: "COLLECTED" } });
    }
    if (to === "CANCELLED") {
      await releaseOrderStock(tx, orderId, actor.id);
      // Give the slot place back.
      await tx.$executeRaw`UPDATE "SlotInstance" SET "bookedCount" = "bookedCount" - 1 WHERE "id" = ${o.slotInstanceId} AND "bookedCount" > 0`;
      await tx.payment.updateMany({ where: { orderId, status: "SUCCESS" }, data: { status: "REFUNDED" } });
    }
    await tx.orderEvent.create({ data: { orderId, status: to as never, source: "STAFF", byUserId: actor.id, note: note?.trim() || null } });
    await audit(tx, actor.email, "ORDER_STATUS", "Order", orderId, { status: from }, { status: to, note: note ?? null });
  });
}
