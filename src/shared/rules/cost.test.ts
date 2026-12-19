import assert from "node:assert/strict";
import test from "node:test";
import { costOfGrams, estimateCostPerKgPaise, marginPct } from "./cost";

test("the cost of a quantity is grams times the cost per kg", () => {
  assert.equal(costOfGrams(1000, 18000), 18000);
  assert.equal(costOfGrams(2500, 18000), 45000);
  assert.equal(costOfGrams(758, 40000), 30320);
  assert.equal(costOfGrams(0, 40000), 0);
});

test("margin is the share of sales left after the cost", () => {
  assert.equal(marginPct(10000, 7000), 30);
  assert.equal(marginPct(12500, 7000), 44);
  assert.equal(marginPct(10000, 12000), -20, "a loss shows as negative");
  assert.equal(marginPct(0, 500), null);
});

test("the demo estimate uses the best cut and 70 percent", () => {
  // 25000 Rs/kg at 70% yield and 22000 at 75%: best is 22000 x 75% = 16500; x 0.7 = 11550
  assert.equal(estimateCostPerKgPaise([{ pricePerKgPaise: 25000, yieldPercent: 70 }, { pricePerKgPaise: 22000, yieldPercent: 75 }]), 12250);
  assert.equal(estimateCostPerKgPaise([]), null);
});
