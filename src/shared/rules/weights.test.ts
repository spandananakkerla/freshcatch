import test from "node:test";
import assert from "node:assert/strict";
import { creditForPack, grossForNetG, linePricePaise, maxNetFromGross, toleranceBand } from "@/shared/rules/weights";

test("line price rounds to the nearest paisa", () => {
  assert.equal(linePricePaise(39000, 500), 19500); // Rs 390/kg x 0.5 kg = Rs 195
  assert.equal(linePricePaise(22000, 250), 5500);
  assert.equal(linePricePaise(33333, 250), 8333); // 8333.25 -> 8333
});

test("gross weight rounds up so stock is never under-reserved", () => {
  assert.equal(grossForNetG(500, 70), 715); // 714.28 -> 715
  assert.equal(grossForNetG(1000, 100), 1000);
  assert.equal(grossForNetG(250, 58), 432); // 431.03 -> 432
  assert.throws(() => grossForNetG(500, 0));
});

test("max net from gross rounds down", () => {
  assert.equal(maxNetFromGross(1000, 58), 580);
  assert.equal(maxNetFromGross(0, 70), 0);
  // round trip: the gross needed for the max net never exceeds the gross available
  for (const y of [50, 58, 62, 70, 88, 100]) {
    const net = maxNetFromGross(4321, y);
    assert.ok(grossForNetG(net, y) <= 4321);
  }
});

test("tolerance band defaults -2% / +5%", () => {
  assert.deepEqual(toleranceBand(500, 2, 5), { minG: 490, maxG: 525 });
});

test("credit only below the band; over-pack is never charged", () => {
  assert.equal(creditForPack(40000, 500, 515, 2), 0); // over-pack: no change
  assert.equal(creditForPack(40000, 500, 490, 2), 0); // at the band edge: no credit
  assert.equal(creditForPack(40000, 500, 480, 2), 800); // 20 g short at Rs 400/kg = Rs 8
});
