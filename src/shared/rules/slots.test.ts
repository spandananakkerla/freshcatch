import test from "node:test";
import assert from "node:assert/strict";
import { newSlotProblem, slotLabel, slotStatus } from "@/shared/rules/slots";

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


const store = { open: "07:00", close: "21:00" };
const existing = [{ start: "08:00", end: "10:00" }, { start: "16:00", end: "18:00" }];

test("a new evening slot inside the opening hours is accepted", () => {
  assert.equal(newSlotProblem({ start: "18:00", end: "20:00" }, store, existing), null);
});

test("a new slot must end after it starts, last 1 to 4 hours and use half hours", () => {
  assert.notEqual(newSlotProblem({ start: "12:00", end: "12:00" }, store, existing), null);
  assert.notEqual(newSlotProblem({ start: "12:00", end: "11:00" }, store, existing), null);
  assert.notEqual(newSlotProblem({ start: "12:00", end: "12:30" }, store, existing), null);
  assert.notEqual(newSlotProblem({ start: "12:00", end: "17:00" }, store, existing), null);
  assert.notEqual(newSlotProblem({ start: "12:10", end: "14:00" }, store, existing), null);
});

test("a new slot must stay inside the store's opening hours and not overlap another slot", () => {
  assert.notEqual(newSlotProblem({ start: "20:00", end: "22:00" }, store, existing), null);
  assert.notEqual(newSlotProblem({ start: "06:00", end: "08:00" }, store, existing), null);
  assert.notEqual(newSlotProblem({ start: "09:00", end: "11:00" }, store, existing), null);
  assert.equal(newSlotProblem({ start: "10:00", end: "12:00" }, store, existing), null); // touching is fine
});
