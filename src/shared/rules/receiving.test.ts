import assert from "node:assert/strict";
import test from "node:test";
import { receivingProblem, suggestQuality, type ReceivingInput } from "./receiving";

const ok: ReceivingInput = { weighedG: 20000, rejectedG: 0, tempC: 2.5, quality: "OK", rejectReason: "", note: "" };

test("a cold, complete delivery is fine", () => assert.equal(receivingProblem(ok), null));

test("the suggested quality follows the temperature", () => {
  assert.equal(suggestQuality(null), "OK"); assert.equal(suggestQuality(3.9), "OK"); assert.equal(suggestQuality(4), "OK");
  assert.equal(suggestQuality(4.1), "BORDERLINE"); assert.equal(suggestQuality(8), "BORDERLINE"); assert.equal(suggestQuality(8.1), "REJECTED");
});

test("the weight and the temperature are required and sensible", () => {
  assert.match(receivingProblem({ ...ok, weighedG: 50 }) ?? "", /weight that arrived/);
  assert.match(receivingProblem({ ...ok, tempC: null }) ?? "", /temperature/);
  assert.match(receivingProblem({ ...ok, tempC: 99 }) ?? "", /temperature/);
  assert.match(receivingProblem({ ...ok, rejectedG: 30000 }) ?? "", /cannot be more/);
});

test("a delivery above 8 degrees must be rejected in full", () => {
  assert.match(receivingProblem({ ...ok, tempC: 9 }) ?? "", /reject all/);
  assert.equal(receivingProblem({ ...ok, tempC: 9, quality: "REJECTED", rejectedG: 20000, rejectReason: "Warm on arrival" }), null);
});

test("between 4 and 8 degrees it can pass only with a note", () => {
  assert.match(receivingProblem({ ...ok, tempC: 6 }) ?? "", /cannot be marked as fully passed/);
  assert.match(receivingProblem({ ...ok, tempC: 6, quality: "BORDERLINE" }) ?? "", /Add a note/);
  assert.equal(receivingProblem({ ...ok, tempC: 6, quality: "BORDERLINE", note: "Ice melted in the crate; used within the hour" }), null);
});

test("a partly rejected delivery needs a reason", () => {
  assert.match(receivingProblem({ ...ok, rejectedG: 3000 }) ?? "", /reason/);
  assert.equal(receivingProblem({ ...ok, rejectedG: 3000, rejectReason: "Damaged pieces" }), null);
});

test("rejected means all of it, and all rejected means rejected", () => {
  assert.match(receivingProblem({ ...ok, quality: "REJECTED", rejectedG: 5000, rejectReason: "Smell" }) ?? "", /all of it is rejected/);
  assert.match(receivingProblem({ ...ok, rejectedG: 20000, rejectReason: "Smell" }) ?? "", /must be Rejected/);
});
