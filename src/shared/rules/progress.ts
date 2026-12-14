// Demo-mode order progress (D-076). Minutes after the order's start time at which each stage is reached.
// The real store moves orders by hand (admin portal); this only makes the demo show the whole journey.
import type { OrderStatusKey } from "../order-labels";

export const DEMO_STAGE_MINUTES: { status: OrderStatusKey; afterMin: number; note: string }[] = [
  { status: "CONFIRMED", afterMin: 1, note: "The store accepted your order." },
  { status: "PACKING", afterMin: 3, note: "Cutting and packing started." },
  { status: "PACKED", afterMin: 6, note: "Packed and waiting for the rider." },
  { status: "OUT_FOR_DELIVERY", afterMin: 9, note: "The rider is on the way." },
  { status: "DELIVERED", afterMin: 14, note: "Delivered." },
];

/** When the demo clock starts: at once for today's orders, or from 6 AM on the delivery day for scheduled ones. */
export function demoStartAt(createdAt: Date, slotDayStart6am: Date): Date {
  return createdAt > slotDayStart6am ? createdAt : slotDayStart6am;
}

/** The stages an order should have reached by `now`, in order. */
export function stagesReached(startAt: Date, now: Date): typeof DEMO_STAGE_MINUTES {
  const mins = (now.getTime() - startAt.getTime()) / 60_000;
  return DEMO_STAGE_MINUTES.filter((s) => mins >= s.afterMin);
}
