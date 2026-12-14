import type { SlotStatus } from "../rules/slots";

export type { SlotStatus };

// Data shapes for delivery slots.

export interface TodaySlot {
  templateId: number;
  start: string;
  end: string;
  label: string; // "4–6 PM"
  capacity: number;
  booked: number;
  placesLeft: number;
  status: SlotStatus;
}

/** One delivery day: today, or tomorrow once today's slots are over (or for planning ahead). */
export interface SlotDay {
  key: "today" | "tomorrow";
  date: string; // YYYY-MM-DD, Asia/Kolkata
  word: "Today" | "Tomorrow";
  slots: TodaySlot[];
  hasOpen: boolean;
}

export interface SlotDays {
  days: SlotDay[]; // today first, then tomorrow
  /** The first slot a customer can still book, with its day. */
  next: { day: SlotDay["key"]; slot: TodaySlot } | null;
}
