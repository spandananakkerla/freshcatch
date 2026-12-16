import { TRACKING_MODE } from "@/backend/config";
import { prisma } from "@/backend/db/client";
import { consumeOrderStock } from "@/backend/services/stock";
import { STAGE_ORDER, demoStartAt, demoTimeline, stagesReached } from "@/shared/rules/progress";
import { slotStartsAt } from "@/shared/rules/time";

// Demo mode only (D-076): orders move through their stages on their own, worked out when someone looks at them, so no
// background job is needed. In live mode the store's admin moves orders by hand, so this does nothing.

const ORDER: string[] = ["PLACED", ...STAGE_ORDER];

export async function advanceDemoOrders(where: { userId: number; id?: number }, now: Date = new Date()): Promise<void> {
  if (TRACKING_MODE !== "demo") return;
  const orders = await prisma.order.findMany({
    where: { ...where, isDemo: true, status: { notIn: ["DELIVERED", "CANCELLED"] }, stockPending: false },
    include: { slotInstance: { include: { template: true } } },
  });
  for (const o of orders) {
    const dayStart = slotStartsAt(o.slotInstance.date, "06:00");
    const timeline = demoTimeline(demoStartAt(o.createdAt, dayStart), slotStartsAt(o.slotInstance.date, o.slotInstance.template.startTime));
    const reached = stagesReached(timeline, now);
    const have = ORDER.indexOf(o.status);
    for (const stage of reached) {
      if (ORDER.indexOf(stage.status) <= have) continue;
      const prev = ORDER[ORDER.indexOf(stage.status) - 1];
      const at = stage.at;
      await prisma.$transaction(async (tx) => {
        // Only one request can make each step (the status must still be the previous one).
        const moved = await tx.order.updateMany({ where: { id: o.id, status: prev as never }, data: { status: stage.status as never } });
        if (moved.count !== 1) return;
        await tx.orderEvent.create({ data: { orderId: o.id, status: stage.status as never, source: "DEMO_SIM", note: stage.note, at } });
        if (stage.status === "DELIVERED") {
          await consumeOrderStock(tx, o.id);
          await tx.payment.updateMany({ where: { orderId: o.id, method: "COD", status: "PENDING" }, data: { status: "COLLECTED" } });
        }
      });
    }
  }
}
