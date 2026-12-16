import assert from "node:assert/strict";
import test from "node:test";
import { capacityProblem, resolveCapacity } from "./capacity";

test("the most specific limit wins", () => {
  assert.deepEqual(resolveCapacity(5, 8, 12), { value: 5, source: "slot" });
  assert.deepEqual(resolveCapacity(null, 8, 12), { value: 8, source: "store" });
  assert.deepEqual(resolveCapacity(null, null, 12), { value: 12, source: "global" });
  assert.deepEqual(resolveCapacity(null, null, null), { value: 10, source: "built-in" });
  assert.deepEqual(resolveCapacity(undefined, undefined, undefined), { value: 10, source: "built-in" });
});

test("a limit must be a sensible whole number", () => {
  assert.equal(capacityProblem(10), null);
  assert.equal(capacityProblem(1), null);
  assert.equal(capacityProblem(200), null);
  for (const n of [0, -3, 201, 2.5, NaN]) assert.notEqual(capacityProblem(n), null, String(n));
});
