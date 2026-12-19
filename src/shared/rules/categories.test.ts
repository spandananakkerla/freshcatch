import assert from "node:assert/strict";
import test from "node:test";
import { categoryKeyFromName, categoryProblem, isCategoryKey } from "./categories";

const none = { names: [] as string[], keys: [] as string[] };

test("a key is made from the name", () => {
  assert.equal(categoryKeyFromName("Farm Eggs"), "FARM_EGGS");
  assert.equal(categoryKeyFromName("  Ready-to-cook  "), "READY_TO_COOK");
  assert.equal(categoryKeyFromName("Mutton"), "MUTTON");
  assert.equal(categoryKeyFromName("!!"), "");
});

test("keys are checked", () => {
  assert.ok(isCategoryKey("EGGS")); assert.ok(isCategoryKey("READY_TO_COOK"));
  assert.ok(!isCategoryKey("eggs")); assert.ok(!isCategoryKey("1EGGS")); assert.ok(!isCategoryKey("")); assert.ok(!isCategoryKey(null));
});

test("a good category passes", () => assert.equal(categoryProblem({ name: "Farm Eggs", hsn: "0407" }, none, true), null));

test("the name, the code and the description are checked", () => {
  assert.match(categoryProblem({ name: "E", hsn: "0407" }, none, true) ?? "", /2 to 30/);
  assert.match(categoryProblem({ name: "123", hsn: "0407" }, none, true) ?? "", /two letters/);
  assert.match(categoryProblem({ name: "Eggs", hsn: "04" }, none, true) ?? "", /4 to 8 digits/);
  assert.match(categoryProblem({ name: "Eggs", hsn: "ABCD" }, none, true) ?? "", /4 to 8 digits/);
  assert.match(categoryProblem({ name: "Eggs", hsn: "0407", blurb: "x".repeat(91) }, none, true) ?? "", /description/);
});

test("a name or key that exists is refused, but a category may keep its own name", () => {
  assert.match(categoryProblem({ name: "fish", hsn: "0302" }, { names: ["Fish"], keys: ["FISH"] }, true) ?? "", /already exists/);
  assert.match(categoryProblem({ name: "Fish!", hsn: "0302" }, { names: ["Fish"], keys: ["FISH"] }, true) ?? "", /similar name/);
  assert.equal(categoryProblem({ name: "Fish", hsn: "0302" }, { names: [], keys: ["FISH"] }, false), null, "editing itself: its own name and key are not 'taken'");
});
