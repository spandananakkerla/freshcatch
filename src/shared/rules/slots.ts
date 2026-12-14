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
