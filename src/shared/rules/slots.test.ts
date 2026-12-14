import test from "node:test";
import assert from "node:assert/strict";
import { slotLabel, slotStatus } from "@/shared/rules/slots";

test("slot labels read naturally", () => {
  assert.equal(slotLabel("16:00", "18:00"), "4–6 PM");
  assert.equal(slotLabel("08:00", "10:00"), "8–10 AM");
  assert.equal(slotLabel("10:00", "12:00"), "10 AM–12 PM");
  assert.equal(slotLabel("12:00", "14:00"), "12–2 PM");
});

test("a slot closes at its cutoff and is full at capacity", () => {
  const base = { startMin: 16 * 60, cutoffMin: 120, capacity: 10, booked: 3 };
  assert.equal(slotStatus({ ...base, nowMin: 13 * 60 + 59 }), "OPEN"); // 1 minute before the 2 h cutoff
  assert.equal(slotStatus({ ...base, nowMin: 14 * 60 }), "CLOSED"); // at cutoff
  assert.equal(slotStatus({ ...base, nowMin: 9 * 60, booked: 10 }), "FULL");
  assert.equal(slotStatus({ ...base, nowMin: 9 * 60, booked: 9 }), "OPEN"); // last place
  assert.equal(slotStatus({ ...base, nowMin: 15 * 60, booked: 10 }), "CLOSED"); // closed wins over full
});
