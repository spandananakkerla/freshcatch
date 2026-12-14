import assert from "node:assert/strict";
import test from "node:test";
import { cutProblems, rupeesToPaise, slugify } from "./catalogue";

test("slugify makes url-safe names", () => {
  assert.equal(slugify("Rohu Fish (Fresh)"), "rohu-fish-fresh");
  assert.equal(slugify("  Mutton   Curry-Cut! "), "mutton-curry-cut");
});

test("rupees become paise, bad input is rejected", () => {
  assert.equal(rupeesToPaise("249.5"), 24950);
  assert.equal(rupeesToPaise("1,299"), 129900);
  assert.equal(rupeesToPaise("abc"), null);
  assert.equal(rupeesToPaise(-5), null);
});

test("boneless must cost more than the other cuts", () => {
  const ok = [
    { cut: "WHOLE" as const, pricePerKgPaise: 20000, yieldPercent: 70, active: true },
    { cut: "BONELESS" as const, pricePerKgPaise: 30000, yieldPercent: 95, active: true },
  ];
  assert.deepEqual(cutProblems(ok), []);
  const bad = [ok[0], { ...ok[1], pricePerKgPaise: 20000 }];
  assert.ok(cutProblems(bad).some((p) => p.includes("Boneless must cost more")));
  // an inactive cheaper cut does not count
  assert.deepEqual(cutProblems([{ ...ok[0], active: false }, { ...ok[1], pricePerKgPaise: 10000 }]), []);
});

test("price, yield, duplicates and empty sets are checked", () => {
  assert.ok(cutProblems([{ cut: "WHOLE", pricePerKgPaise: 100, yieldPercent: 70, active: true }]).some((p) => p.includes("Price")));
  assert.ok(cutProblems([{ cut: "WHOLE", pricePerKgPaise: 20000, yieldPercent: 10, active: true }]).some((p) => p.includes("Yield")));
  assert.ok(cutProblems([{ cut: "WHOLE", pricePerKgPaise: 20000, yieldPercent: 70, active: false }]).some((p) => p.includes("at least one")));
  const d = { cut: "WHOLE" as const, pricePerKgPaise: 20000, yieldPercent: 70, active: true };
  assert.ok(cutProblems([d, d]).some((p) => p.includes("once")));
});
