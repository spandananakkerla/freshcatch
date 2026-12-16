import assert from "node:assert/strict";
import test from "node:test";
import { products } from "../../../prisma/seed-data";
import { checkRecipes, handWrittenRecipes } from "./recipes";

test("every product and cut in the seed has a valid pair of hand-written recipes", () => {
  let combos = 0;
  for (const p of products) {
    for (const c of p.cuts) {
      combos++;
      const rs = handWrittenRecipes(p.slug, p.category, c.cut, p.name);
      assert.equal(checkRecipes(rs), null, `${p.slug} ${c.cut}`);
    }
  }
  assert.ok(combos >= 40, `only ${combos} combinations checked`);
});

test("recipes name the product they are for", () => {
  const rs = handWrittenRecipes("rohu-fish", "FISH", "WHOLE", "Rohu");
  assert.match(rs[0].title, /Rohu/);
  const salmon = handWrittenRecipes("hilsa-fish", "FISH", "CURRY_CUT", "Hilsa (Ilish)");
  assert.match(salmon[0].title, /hilsa/i);
});

test("the check rejects what must never be shown", () => {
  const ok = handWrittenRecipes("rohu-fish", "FISH", "WHOLE", "Rohu");
  assert.equal(checkRecipes([ok[0]]), "1 recipes instead of 2");
  assert.notEqual(checkRecipes([{ ...ok[0], steps: ["Step one is fine and long enough.", "b", "c", "d", "e", "f"] }, ok[1]]), null);
  assert.notEqual(checkRecipes([{ ...ok[0], steps: ["Mix <b>everything</b> together well."] }, ok[1]]), null);
  assert.notEqual(checkRecipes([{ ...ok[0], title: "This fish cures everything" }, ok[1]]), null);
  assert.notEqual(checkRecipes([{ ...ok[0], minutes: 0 }, ok[1]]), null);
});
