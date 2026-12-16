import assert from "node:assert/strict";
import test from "node:test";
import { estimatePaise } from "./jinn-cost";

test("no tokens cost nothing, and any use costs at least a paisa", () => {
  assert.equal(estimatePaise(0, 0), 0);
  assert.equal(estimatePaise(10, 5), 1);
});

test("a million tokens each way is $0.60, about 5400 paise", () => {
  assert.equal(estimatePaise(1_000_000, 1_000_000), 5400);
});
