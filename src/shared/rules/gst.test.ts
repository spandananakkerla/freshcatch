import assert from "node:assert/strict";
import test from "node:test";
import { dummyGstin, gstBreakdown, gstIncluded, gstinProblem, gstLine, STATE_CODE } from "./gst";

test("tax inside a GST-inclusive amount", () => {
  assert.equal(gstIncluded(2900, 18), 442); // 29.00 includes 4.42 of GST
  assert.equal(gstIncluded(2900, 0), 0);
  assert.equal(gstIncluded(10000, 5), 476);
});

test("a line splits into taxable value, CGST and SGST that add back to the amount", () => {
  const l = gstLine("Delivery", "9968", 2900, 18);
  assert.equal(l.taxablePaise + l.cgstPaise + l.sgstPaise, 2900);
  assert.equal(l.cgstPaise + l.sgstPaise, 442);
  assert.ok(Math.abs(l.cgstPaise - l.sgstPaise) <= 1);
});

test("an order: food at 0 percent, fees at 18 percent, total unchanged", () => {
  const b = gstBreakdown({ items: [{ description: "Catla, whole, 1 kg x 2", category: "FISH", amountPaise: 52000 }], cleaningPaise: 6000, deliveryPaise: 2900, itemsPercent: 0, feesPercent: 18 });
  assert.equal(b.totals.totalPaise, 60900);
  assert.equal(b.totals.gstPaise, 915 + 442); // 6000 and 2900 at 18 percent
  assert.equal(b.totals.taxablePaise + b.totals.gstPaise, 60900);
  assert.equal(b.lines[0].code, "0302");
  assert.equal(b.lines[0].cgstPaise, 0);
});

test("changing the item rate changes only the tax, never the total", () => {
  const input = { items: [{ description: "Chicken", category: "CHICKEN" as const, amountPaise: 25000 }], cleaningPaise: 0, deliveryPaise: 2900, feesPercent: 18 };
  const a = gstBreakdown({ ...input, itemsPercent: 0 });
  const b = gstBreakdown({ ...input, itemsPercent: 5 });
  assert.equal(a.totals.totalPaise, b.totals.totalPaise);
  assert.ok(b.totals.gstPaise > a.totals.gstPaise);
});

test("made-up GSTINs look right and pass the check", () => {
  for (const [city, code] of Object.entries(STATE_CODE)) {
    const g = dummyGstin(code);
    assert.equal(g.length, 15, city);
    assert.equal(gstinProblem(g), null, g);
    assert.match(g, /^\d{2}ABCDE1234F1Z[0-9A-Z]$/);
  }
});

test("a wrong GSTIN is refused with a plain message", () => {
  assert.notEqual(gstinProblem("12345"), null);
  const good = dummyGstin("36");
  assert.notEqual(gstinProblem(good.slice(0, 14) + (good[14] === "A" ? "B" : "A")), null);
  assert.equal(gstinProblem(good.toLowerCase()), null);
});

test("an invoice line uses the GST code of its category, and falls back to the built-in code (D-202)", () => {
  const items = [
    { description: "Farm eggs, tray", category: "FARM_EGGS", amountPaise: 20000, hsn: "0407" },
    { description: "Rohu, whole", category: "FISH", amountPaise: 30000 },
    { description: "Unknown thing", category: "MYSTERY", amountPaise: 1000 },
  ];
  const b = gstBreakdown({ items, cleaningPaise: 0, deliveryPaise: 0, itemsPercent: 0, feesPercent: 18 });
  assert.deepEqual(b.lines.map((l) => l.code), ["0407", "0302", "0000"]);
  assert.equal(b.totals.totalPaise, 51000);
});
