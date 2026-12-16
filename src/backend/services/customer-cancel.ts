import { prisma } from "@/backend/db/client";
import { audit } from "@/backend/services/admin/audit";
import { advanceDemoOrders } from "@/backend/services/progress";
import { releaseOrderStock } from "@/backend/services/stock";
import type { OrderStatusKey } from "@/shared/order-labels";
import { cancelNote, cancelReasonProblem, customerCanCancel } from "@/shared/rules/cancel";

export class CancelError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

/**
 * A customer cancels their own order (D-093). Stock, the slot place and the payment follow in one transaction,
 * exactly as when the store cancels. Someone else's order looks like a missing order.
 */
export async function cancelOrderForUser(user: { id: number; email: string }, orderId: number, reason: string, detail: string): Promise<void> {
  const problem = cancelReasonProblem(reason, detail);
  if (problem) throw new CancelError(problem);
  await advanceDemoOrders({ userId: user.id, id: orderId }); // bring the stage up to date before deciding

  await prisma.$transaction(async (tx) => {
    const o = await tx.order.findFirst({ where: { id: orderId, userId: user.id } });
    if (!o) throw new CancelError("Order not found.", 404);
    const from = o.status as OrderStatusKey;
    if (from === "CANCELLED") throw new CancelError("This order is already cancelled.", 409);
    if (from === "DELIVERED") throw new CancelError("This order has already been delivered, so it can no longer be cancelled.", 409);
    if (!customerCanCancel(from)) throw new CancelError("Your order is already being prepared, so it can no longer be cancelled.", 409);

    // Only one request can make this change: the status must still be what we just read.
    const moved = await tx.order.updateMany({ where: { id: orderId, status: from as never }, data: { status: "CANCELLED" as never } });
    if (moved.count !== 1) throw new CancelError("Your order just moved on and can no longer be cancelled.", 409);

    await releaseOrderStock(tx, orderId, user.id);
    await tx.$executeRaw`UPDATE "SlotInstance" SET "bookedCount" = "bookedCount" - 1 WHERE "id" = ${o.slotInstanceId} AND "bookedCount" > 0`;
    await tx.payment.updateMany({ where: { orderId, status: "SUCCESS" }, data: { status: "REFUNDED" } });
    await tx.orderEvent.create({ data: { orderId, status: "CANCELLED" as never, source: "SYSTEM", byUserId: user.id, note: cancelNote(reason, detail) } });
    await audit(tx, user.email, "ORDER_CANCEL_CUSTOMER", "Order", orderId, { status: from }, { status: "CANCELLED", reason, detail: detail.trim() || null });
  });
}
