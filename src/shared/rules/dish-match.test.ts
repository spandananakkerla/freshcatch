import assert from "node:assert/strict";
import test from "node:test";
import { categoryOf, dishKey, dishWords, editDistance, findDish, sameWord, specificWords } from "./dish-match";

const rows = [
  { key: "chicken tikka masala", title: "Chicken Tikka Masala", category: "CHICKEN", aliases: "" },
  { key: "chicken tikka", title: "Chicken Tikka", category: "CHICKEN", aliases: "" },
  { key: "chicken lollipop", title: "Chicken Lollipop", category: "CHICKEN", aliases: "chicken lolipop" },
  { key: "fish tikka", title: "Fish Tikka", category: "FISH", aliases: "" },
  { key: "prawn masala", title: "Prawn Masala", category: "PRAWNS", aliases: "" },
];

test("filler words are dropped and the dish words stay", () => {
  assert.deepEqual(dishWords("How to make Chicken tikka receipe please"), ["chicken", "tikka"]);
  assert.deepEqual(specificWords(dishWords("chicken lolipop")), ["lolipop"]);
  assert.equal(categoryOf(dishWords("prawns masala")), "PRAWNS");
});

test("one wrong letter is forgiven in words of five letters or more", () => {
  assert.equal(editDistance("lolipop", "lollipop"), 1);
  assert.equal(sameWord("lolipop", "lollipop"), true);
  assert.equal(sameWord("tikka", "tikki"), true);
  assert.equal(sameWord("fry", "fri"), false); // short words must match exactly
  assert.equal(sameWord("masala", "tikka"), false);
});

test("the dish is found, typos included, and the closest name wins", () => {
  assert.equal(findDish("Chicken tikka receipe", rows)?.key, "chicken tikka");
  assert.equal(findDish("chicken tikka masala", rows)?.key, "chicken tikka masala");
  assert.equal(findDish("chicken lolipop", rows)?.key, "chicken lollipop");
  assert.equal(findDish("prawn masla", rows)?.key, "prawn masala");
});

test("the product the customer named must match: fish tikka is not chicken tikka", () => {
  assert.equal(findDish("fish tikka", rows)?.key, "fish tikka");
  assert.equal(findDish("mutton tikka", rows), null);
  assert.equal(findDish("recipe for chicken", rows), null); // no dish named
});

test("saved keys are plain lower case", () => {
  assert.equal(dishKey("Chicken  Tikka-Masala!"), "chicken tikka masala");
});
