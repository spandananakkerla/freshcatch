import test from "node:test";
import assert from "node:assert/strict";
import { cartTotals, grossNeededByProduct, shortProducts, type PricedLine } from "@/shared/rules/pricing";
import { DECLINED_TEST_CARD, SUCCESS_TEST_CARD, cardOutcome, expiryValid, luhnValid } from "@/shared/rules/payment";

const fish: PricedLine = { productId: 1, pricePerKgPaise: 24000, yieldPercent: 62, netG: 500, qty: 1, cleaning: true };
const chicken: PricedLine = { productId: 2, pricePerKgPaise: 22000, yieldPercent: 80, netG: 1000, qty: 2, cleaning: false };
const fees = { cleaningFeePaise: 3000, deliveryFeePaise: 2900, minOrderPaise: 19900 };

test("totals: weight price, cleaning per pack, delivery fee", () => {
  const t = cartTotals([fish, chicken], fees);
  assert.equal(t.weightPaise, 12000 + 44000);
  assert.equal(t.cleaningPaise, 3000);
  assert.equal(t.subtotalPaise, 59000);
  assert.equal(t.totalPaise, 59000 + 2900);
  assert.equal(t.shortfallPaise, 0);
});

test("cleaning is charged per pack, not per line", () => {
  const t = cartTotals([{ ...fish, qty: 3 }], fees);
  assert.equal(t.cleaningPaise, 9000);
});

test("minimum order shortfall and empty cart", () => {
  const t = cartTotals([{ ...fish, cleaning: false }], fees); // Rs 120 < Rs 199
  assert.equal(t.shortfallPaise, 7900);
  const e = cartTotals([], fees);
  assert.equal(e.totalPaise, 0);
  assert.equal(e.deliveryFeePaise, 0);
  assert.equal(e.shortfallPaise, 0);
});

test("stock need is combined across cuts of the same product", () => {
  const a: PricedLine = { ...chicken, qty: 1 }; // 1000 g at 80% -> 1250 g
  const b: PricedLine = { ...chicken, qty: 1, netG: 500 }; // 625 g
  assert.equal(grossNeededByProduct([a, b]).get(2), 1875);
  assert.deepEqual(shortProducts([a, b], new Map([[2, 1874]])), [2]);
  assert.deepEqual(shortProducts([a, b], new Map([[2, 1875]])), []);
  assert.deepEqual(shortProducts([a], new Map()), [2]); // no stock row at all
});

test("card validation and fake outcomes", () => {
  assert.equal(luhnValid(SUCCESS_TEST_CARD), true);
  assert.equal(luhnValid("4111111111111112"), false);
  assert.equal(luhnValid("abcd"), false);
  assert.equal(expiryValid("12/30", new Date("2026-12-14")), true);
  assert.equal(expiryValid("11/26", new Date("2026-12-14")), false);
  assert.equal(expiryValid("12/26", new Date("2026-12-14")), true); // this month is still valid
  assert.equal(expiryValid("13/30", new Date("2026-12-14")), false);
  assert.equal(cardOutcome(SUCCESS_TEST_CARD).ok, true);
  assert.equal(cardOutcome("4111 1111 1111 1111").ok, true);
  assert.equal(cardOutcome(DECLINED_TEST_CARD).ok, false);
});
