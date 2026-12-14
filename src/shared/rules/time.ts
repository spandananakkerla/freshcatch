// Times are stored in UTC; business days and cutoffs use Asia/Kolkata (D-037).
export const STORE_TIME_ZONE = "Asia/Kolkata";

/** Today's calendar date in Asia/Kolkata as a UTC-midnight Date, suitable for @db.Date columns. */
export function istToday(now: Date = new Date()): Date {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: STORE_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now); // YYYY-MM-DD
  return new Date(`${parts}T00:00:00.000Z`);
}

/** The calendar day `offset` days after `day` (both UTC-midnight dates, as stored in @db.Date columns). */
export function addDays(day: Date, offset: number): Date {
  return new Date(day.getTime() + offset * 86_400_000);
}

export function dayKey(day: Date): string {
  return day.toISOString().slice(0, 10);
}

/** "Today", "Tomorrow" or null, comparing a stored date to the current Asia/Kolkata day. */
export function dayWord(day: Date, now: Date = new Date()): "Today" | "Tomorrow" | null {
  const diff = Math.round((day.getTime() - istToday(now).getTime()) / 86_400_000);
  return diff === 0 ? "Today" : diff === 1 ? "Tomorrow" : null;
}

/** The moment a slot starts: the stored day plus the slot's HH:MM in Asia/Kolkata (UTC+5:30, no daylight saving). */
export function slotStartsAt(day: Date, startHHMM: string): Date {
  return new Date(`${dayKey(day)}T${startHHMM}:00+05:30`);
}
