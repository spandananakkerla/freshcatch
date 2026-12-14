import assert from "node:assert/strict";
import test from "node:test";
import { demoStartAt, stagesReached } from "./progress";
import { addDays, dayWord, slotStartsAt } from "./time";

test("demo orders move through the stages as minutes pass", () => {
  const start = new Date("2026-12-14T14:00:00Z");
  const at = (m: number) => stagesReached(start, new Date(start.getTime() + m * 60_000)).map((s) => s.status);
  assert.deepEqual(at(0), []);
  assert.deepEqual(at(1), ["CONFIRMED"]);
  assert.deepEqual(at(6), ["CONFIRMED", "PACKING", "PACKED"]);
  assert.equal(at(14).at(-1), "DELIVERED");
});

test("a scheduled order does not start before 6 AM on its delivery day", () => {
  const placed = new Date("2026-12-14T14:00:00Z"); // 7:30 PM IST the evening before
  const dayStart = slotStartsAt(new Date("2026-12-15T00:00:00Z"), "06:00");
  assert.equal(demoStartAt(placed, dayStart).getTime(), dayStart.getTime());
  assert.equal(stagesReached(demoStartAt(placed, dayStart), new Date("2026-12-14T15:00:00Z")).length, 0);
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
