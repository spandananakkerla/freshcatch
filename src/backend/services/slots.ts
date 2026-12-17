import { TRACKING_MODE } from "@/backend/config";
import { prisma } from "@/backend/db/client";
import { getGlobalSlotCapacity } from "@/backend/services/slot-capacity";
import { resolveCapacity } from "@/shared/rules/capacity";
import { slotLabel, slotStatus, toMinutes } from "@/shared/rules/slots";
import { STORE_TIME_ZONE, addDays, dayKey, istToday } from "@/shared/rules/time";
import type { SlotDay, SlotDays, TodaySlot } from "@/shared/types/slots";

function istMinutesNow(now: Date): number {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: STORE_TIME_ZONE, hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(now);
  const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0) % 24;
  const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  return h * 60 + m;
}

/**
 * Today's and tomorrow's slots (D-074). Today's slots close shortly before they start; tomorrow's are always open
 * until full, so a customer who misses today can book tomorrow.
 */
export async function getSlotDays(storeId: number, now: Date = new Date()): Promise<SlotDays> {
  const today = istToday(now);
  const tomorrow = addDays(today, 1);
  const [templates, demoCutoff, storeRow, globalCapacity] = await Promise.all([
    prisma.slotTemplate.findMany({
      where: { darkStoreId: storeId, active: true }, // an inactive slot is hidden from customers
      orderBy: { startTime: "asc" },
      include: { instances: { where: { date: { in: [today, tomorrow] } } } },
    }),
    prisma.appSetting.findUnique({ where: { key: "demo_slot_cutoff_minutes" } }),
    prisma.darkStore.findUnique({ where: { id: storeId }, select: { slotCapacity: true } }),
    getGlobalSlotCapacity(),
  ]);
  const nowMin = istMinutesNow(now);
  const demoCutoffMin = typeof demoCutoff?.value === "number" ? demoCutoff.value : 15;

  const build = (date: Date, isToday: boolean): TodaySlot[] =>
    templates.map((t) => {
      const inst = t.instances.find((i) => i.date.getTime() === date.getTime());
      const capacity = inst?.capacity ?? resolveCapacity(t.capacity, storeRow?.slotCapacity, globalCapacity).value;
      const booked = inst?.bookedCount ?? 0;
      const cutoffMin = TRACKING_MODE === "demo" ? demoCutoffMin : t.cutoffMinutes;
      const status = isToday
        ? slotStatus({ nowMin, startMin: toMinutes(t.startTime), cutoffMin, capacity, booked })
        : booked >= capacity ? "FULL" : "OPEN";
      return { templateId: t.id, start: t.startTime, end: t.endTime, label: slotLabel(t.startTime, t.endTime), capacity, booked, placesLeft: Math.max(0, capacity - booked), status };
    });

  const mk = (key: SlotDay["key"], date: Date, word: SlotDay["word"]): SlotDay => {
    const slots = build(date, key === "today");
    return { key, date: dayKey(date), word, slots, hasOpen: slots.some((s) => s.status === "OPEN") };
  };
  const days = [mk("today", today, "Today"), mk("tomorrow", tomorrow, "Tomorrow")];
  const firstDay = days.find((d) => d.hasOpen);
  const slot = firstDay?.slots.find((s) => s.status === "OPEN");
  return { days, next: firstDay && slot ? { day: firstDay.key, slot } : null };
}
