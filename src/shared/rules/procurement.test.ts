import assert from "node:assert/strict";
import test from "node:test";
import { costPerNetKgPaise, cutMarginPct, priceForMargin, priceJump, priceStats, pricingStatus, reorderG, scoreBand, supplierScore } from "./procurement";

test("price statistics", () => {
  assert.deepEqual(priceStats([18000, 18500, 19000]), { min: 18000, max: 19000, avg: 18500, last: 19000, count: 3 });
  assert.equal(priceStats([]), null);
});

test("a price jump is measured against the average of the last five before it", () => {
  assert.deepEqual(priceJump(20000, [18000, 18000, 18000]), { pct: 11.1, flagged: true });
  assert.deepEqual(priceJump(18500, [18000, 18000]), { pct: 2.8, flagged: false });
  assert.equal(priceJump(16000, [18000, 18000])?.flagged, true, "a drop of 11% is flagged too");
  assert.equal(priceJump(100, []), null);
  assert.equal(priceJump(30000, [1000, 1000, 1000, 1000, 1000, 30000, 30000]) !== null, true, "only the last five count");
});

test("a reorder covers tomorrow with a margin and the usual waste, less what is on order", () => {
  assert.equal(reorderG({ avgDailyG: 10000, bookedTomorrowG: 0, wastePct: 0, openPoG: 0 }), 11500, "10 kg a day plus 15%");
  assert.equal(reorderG({ avgDailyG: 10000, bookedTomorrowG: 14000, wastePct: 0, openPoG: 0 }), 16500, "the larger of average and booked");
  assert.equal(reorderG({ avgDailyG: 10000, bookedTomorrowG: 0, wastePct: 0.1, openPoG: 0 }), 13000, "waste added back");
  assert.equal(reorderG({ avgDailyG: 10000, bookedTomorrowG: 0, wastePct: 0.9, openPoG: 0 }), 16500, "waste allowance is capped at 30%");
  assert.equal(reorderG({ avgDailyG: 10000, bookedTomorrowG: 0, wastePct: 0, openPoG: 12000 }), 0, "already on order");
  assert.equal(reorderG({ avgDailyG: 0, bookedTomorrowG: 0, wastePct: 0, openPoG: 0 }), 0, "nothing sold, nothing to order");
});

test("a cut's cost uses the yield, and the margin follows", () => {
  assert.equal(costPerNetKgPaise(18500, 62), 29839);
  assert.equal(cutMarginPct(40000, 29839), 25.4);
  assert.equal(cutMarginPct(24000, 29839), -24.3);
  assert.equal(cutMarginPct(0, 100), 0);
});

test("pricing status and the price that reaches the target", () => {
  assert.equal(pricingStatus(-1, 20), "LOSS"); assert.equal(pricingStatus(12, 20), "LOW"); assert.equal(pricingStatus(20, 20), "OK");
  assert.equal(priceForMargin(29839, 20), 37300, "29839 / 0.8 = 37299 rounded up to the rupee");
  assert.equal(priceForMargin(10000, 99), 0);
});

test("a supplier's score weighs quality, temperature and punctuality", () => {
  const perfect = { deliveries: 10, weighedG: 100000, rejectedG: 0, warmDeliveries: 0, onTime: 10, late: 0 };
  assert.equal(supplierScore(perfect), 100);
  assert.equal(supplierScore({ ...perfect, rejectedG: 10000 }), 96, "10% rejected costs 4 points");
  assert.equal(supplierScore({ ...perfect, warmDeliveries: 5 }), 85);
  assert.equal(supplierScore({ ...perfect, onTime: 5, late: 5 }), 85);
  assert.equal(supplierScore({ ...perfect, onTime: null, late: null, warmDeliveries: 5 }), 79, "no dated orders: scaled over the other 70 points");
  assert.equal(supplierScore({ ...perfect, deliveries: 0 }), null);
  assert.equal(scoreBand(90), "GOOD"); assert.equal(scoreBand(70), "WATCH"); assert.equal(scoreBand(40), "POOR"); assert.equal(scoreBand(null), "NONE");
});
