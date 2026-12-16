import assert from "node:assert/strict";
import test from "node:test";
import { demoStartAt, demoTimeline, stagesReached } from "./progress";
import { addDays, dayWord, slotStartsAt } from "./time";

const ist = (hhmm: string, day = "2026-12-16") => new Date(`${day}T${hhmm}:00+05:30`);
const times = (start: Date, slotStart: Date) => demoTimeline(start, slotStart).map((s) => `${s.status} ${s.at.toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" })}`);

test("placed at 6 AM for the 2-4 PM slot: confirmed in a minute, packing an hour before the slot, delivered when it starts", () => {
  assert.deepEqual(times(ist("06:00"), ist("14:00")), ["CONFIRMED 06:01", "PACKING 13:00", "PACKED 13:01", "OUT_FOR_DELIVERY 13:02", "DELIVERED 14:00"]);
});

test("placed shortly before the slot: packing starts straight after confirming, still delivered when the slot starts", () => {
  assert.deepEqual(times(ist("13:30"), ist("14:00")), ["CONFIRMED 13:31", "PACKING 13:32", "PACKED 13:33", "OUT_FOR_DELIVERY 13:34", "DELIVERED 14:00"]);
});

test("placed so late that the rider leaves after the slot starts: delivered a minute after leaving, never before", () => {
  assert.deepEqual(times(ist("13:58"), ist("14:00")), ["CONFIRMED 13:59", "PACKING 14:00", "PACKED 14:01", "OUT_FOR_DELIVERY 14:02", "DELIVERED 14:03"]);
});

test("a scheduled order follows the delivery day: the clock starts at 6 AM and packing is an hour before its slot", () => {
  const placed = ist("20:00", "2026-12-15");
  const dayStart = slotStartsAt(new Date("2026-12-16T00:00:00Z"), "06:00");
  const start = demoStartAt(placed, dayStart);
  assert.equal(start.getTime(), dayStart.getTime());
  assert.deepEqual(times(start, ist("08:00")), ["CONFIRMED 06:01", "PACKING 07:00", "PACKED 07:01", "OUT_FOR_DELIVERY 07:02", "DELIVERED 08:00"]);
});

test("stages reached as the clock moves", () => {
  const tl = demoTimeline(ist("06:00"), ist("14:00"));
  const at = (hhmm: string) => stagesReached(tl, ist(hhmm)).map((s) => s.status);
  assert.deepEqual(at("06:00"), []);
  assert.deepEqual(at("06:01"), ["CONFIRMED"]);
  assert.deepEqual(at("12:59"), ["CONFIRMED"]);
  assert.deepEqual(at("13:01"), ["CONFIRMED", "PACKING", "PACKED"]);
  assert.equal(at("13:59").at(-1), "OUT_FOR_DELIVERY");
  assert.equal(at("14:00").at(-1), "DELIVERED");
});

test("today's order starts at once", () => {
  const placed = new Date("2026-12-14T08:00:00Z");
  const dayStart = slotStartsAt(new Date("2026-12-14T00:00:00Z"), "06:00");
  assert.equal(demoStartAt(placed, dayStart).getTime(), placed.getTime());
});

test("today and tomorrow are worked out in Asia/Kolkata", () => {
  const lateEveningUtc = new Date("2026-12-14T19:00:00Z"); // already 12:30 AM on the 15th in India
  assert.equal(dayWord(new Date("2026-12-15T00:00:00Z"), lateEveningUtc), "Today");
  assert.equal(dayWord(addDays(new Date("2026-12-15T00:00:00Z"), 1), lateEveningUtc), "Tomorrow");
  assert.equal(dayWord(new Date("2026-12-20T00:00:00Z"), lateEveningUtc), null);
});
