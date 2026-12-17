import assert from "node:assert/strict";
import test from "node:test";
import { mainItemGrams, suggestedCut, suggestedPack } from "./cooking";

test("the main item's weight is read from the first ingredient lines", () => {
  assert.equal(mainItemGrams(["500 g Chicken Wings", "1 tbsp ginger"]), 500);
  assert.equal(mainItemGrams(["1 kg mutton, curry cut"]), 1000);
  assert.equal(mainItemGrams(["1.5 kg prawns"]), 1500);
  assert.equal(mainItemGrams(["Chicken", "2 onions"]), null);
});

test("the pack size is the nearest one we sell", () => {
  assert.equal(suggestedPack(["750 g Chicken Wings"]), 500); // equally near 500 and 1000: the smaller pack (the customer can raise it)
  assert.equal(suggestedPack(["800 g Chicken Wings"]), 1000);
  assert.equal(suggestedPack(["600 g fish"]), 500);
  assert.equal(suggestedPack(["300 g prawns"]), 250);
  assert.equal(suggestedPack(["2 kg mutton"]), 1000);
  assert.equal(suggestedPack(["some chicken"]), 500);
});

test("the cut follows the recipe's words, else the first buyable cut", () => {
  const cuts = [
    { id: 1, label: "Whole", available: true, maxNetG: 2000 },
    { id: 2, label: "Curry cut", available: true, maxNetG: 2000 },
    { id: 3, label: "Boneless", available: false, maxNetG: 0 },
  ];
  assert.equal(suggestedCut(cuts, "Boneless chicken, cubed")?.id, 1); // boneless is sold out: the first buyable cut
  assert.equal(suggestedCut(cuts, "Chicken curry with curry cut pieces")?.id, 2);
  assert.equal(suggestedCut(cuts.map((c) => ({ ...c, available: false })), "anything"), null);
});

test("cooking phrases point to a cut", () => {
  const cuts = [
    { id: 1, label: "Whole", available: true, maxNetG: 2000 },
    { id: 2, label: "Curry cut", available: true, maxNetG: 2000 },
    { id: 3, label: "Boneless", available: true, maxNetG: 2000 },
  ];
  assert.equal(suggestedCut(cuts, "750 g Broiler Chicken, cut into pieces")?.id, 2);
  assert.equal(suggestedCut(cuts, "chicken tikka, cubed")?.id, 3);
  assert.equal(suggestedCut(cuts, "grilled whole fish")?.id, 1);
});
