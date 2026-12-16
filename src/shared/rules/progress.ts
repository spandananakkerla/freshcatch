// Demo-mode order progress (D-076, D-112). The real store moves orders by hand (admin portal); this only makes the demo
// show a believable journey that follows the delivery slot.
//
//   Confirmed        1 minute after the order starts
//   Packing          at most 1 hour before the slot starts (at once, if that time has already passed)
//   Packed           1 minute later
//   Out for delivery 1 minute later
//   Delivered        when the slot starts (never before the order is out for delivery)
import type { OrderStatusKey } from "../order-labels";

export const STAGE_NOTES: Record<"CONFIRMED" | "PACKING" | "PACKED" | "OUT_FOR_DELIVERY" | "DELIVERED", string> = {
  CONFIRMED: "The store accepted your order.",
  PACKING: "Cutting and packing started.",
  PACKED: "Packed and waiting for the rider.",
  OUT_FOR_DELIVERY: "The rider is on the way.",
  DELIVERED: "Delivered.",
};

/** The stages after Placed, in order. */
export const STAGE_ORDER = ["CONFIRMED", "PACKING", "PACKED", "OUT_FOR_DELIVERY", "DELIVERED"] as const satisfies readonly OrderStatusKey[];

export const STEP_MINUTES = 1;
export const PACKING_LEAD_MINUTES = 60;

export interface StageTime { status: (typeof STAGE_ORDER)[number]; at: Date; note: string }

/** When the demo clock starts: at once for today's orders, or from 6 AM on the delivery day for scheduled ones. */
export function demoStartAt(createdAt: Date, slotDayStart6am: Date): Date {
  return createdAt > slotDayStart6am ? createdAt : slotDayStart6am;
}

const plus = (d: Date, min: number) => new Date(d.getTime() + min * 60_000);

/** The time of every stage of an order, from when its clock starts and when its slot starts. */
export function demoTimeline(startAt: Date, slotStart: Date): StageTime[] {
  const confirmed = plus(startAt, STEP_MINUTES);
  const earliestPacking = plus(slotStart, -PACKING_LEAD_MINUTES);
  const packing = new Date(Math.max(plus(confirmed, STEP_MINUTES).getTime(), earliestPacking.getTime()));
  const packed = plus(packing, STEP_MINUTES);
  const out = plus(packed, STEP_MINUTES);
  const delivered = new Date(Math.max(slotStart.getTime(), plus(out, STEP_MINUTES).getTime()));
  const at = [confirmed, packing, packed, out, delivered];
  return STAGE_ORDER.map((status, i) => ({ status, at: at[i], note: STAGE_NOTES[status] }));
}

/** The stages an order should have reached by `now`, in order. */
export function stagesReached(timeline: StageTime[], now: Date): StageTime[] {
  return timeline.filter((s) => s.at.getTime() <= now.getTime());
}
