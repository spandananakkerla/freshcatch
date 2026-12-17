// Pure slot rules (no database), so they can be unit-tested.
export type SlotStatus = "OPEN" | "FULL" | "CLOSED";

function twelve(hhmm: string): { h: number; ap: string } {
  const h24 = Number(hhmm.split(":")[0]);
  return { h: h24 % 12 === 0 ? 12 : h24 % 12, ap: h24 >= 12 ? "PM" : "AM" };
}

/** "16:00","18:00" -> "4–6 PM"; "10:00","12:00" -> "10 AM–12 PM". */
export function slotLabel(start: string, end: string): string {
  const s = twelve(start), e = twelve(end);
  return s.ap === e.ap ? `${s.h}–${e.h} ${e.ap}` : `${s.h} ${s.ap}–${e.h} ${e.ap}`;
}

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

/** A slot closes at start minus cutoff; otherwise it is full at capacity. Closed wins over full. */
export function slotStatus(args: { nowMin: number; startMin: number; cutoffMin: number; capacity: number; booked: number }): SlotStatus {
  if (args.nowMin >= args.startMin - args.cutoffMin) return "CLOSED";
  if (args.booked >= args.capacity) return "FULL";
  return "OPEN";
}

const HHMM = /^([01]\d|2[0-3]):(00|30)$/;

/**
 * Why a new delivery slot cannot be added, in plain words, or null. Slots start and end on the hour or half hour, last
 * between 1 and 4 hours, stay inside the store's opening hours and never overlap another slot of the same store.
 */
export function newSlotProblem(slot: { start: string; end: string }, store: { open: string; close: string }, existing: { start: string; end: string }[]): string | null {
  if (!HHMM.test(slot.start) || !HHMM.test(slot.end)) return "Choose a start and an end time on the hour or half hour.";
  const s = toMinutes(slot.start), e = toMinutes(slot.end);
  if (e <= s) return "The slot must end after it starts.";
  if (e - s < 60) return "A slot must last at least 1 hour.";
  if (e - s > 240) return "A slot can last at most 4 hours.";
  if (s < toMinutes(store.open) || e > toMinutes(store.close)) return `The slot must fall inside the store's opening hours (${slotLabel(store.open, store.close)}).`;
  const clash = existing.find((x) => s < toMinutes(x.end) && toMinutes(x.start) < e);
  if (clash) return `It overlaps the ${slotLabel(clash.start, clash.end)} slot.`;
  return null;
}
