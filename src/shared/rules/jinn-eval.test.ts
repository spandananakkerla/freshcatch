import assert from "node:assert/strict";
import test from "node:test";
import { EVAL_CASES } from "./jinn-eval-cases";
import { understand } from "./jinn";
import { detectLang } from "./jinn-text";

// The parts of the evaluation set that need no database: what the basic mode understands and which language it detects.
test("the basic mode finds the expected intent for every eval case that names one", () => {
  const wrong = EVAL_CASES.filter((c) => c.intent && understand(c.message.replace("{OTHER}", "123")).intent !== c.intent).map((c) => `${c.id}: "${c.message}" gave ${understand(c.message).intent}, expected ${c.intent}`);
  assert.deepEqual(wrong, []);
});

test("the language of every eval case that names one is detected", () => {
  const wrong = EVAL_CASES.filter((c) => c.lang && detectLang(c.message) !== c.lang).map((c) => `${c.id}: ${detectLang(c.message)} not ${c.lang}`);
  assert.deepEqual(wrong, []);
});

test("every eval case has a unique id and at least one expectation", () => {
  assert.equal(new Set(EVAL_CASES.map((c) => c.id)).size, EVAL_CASES.length);
  for (const c of EVAL_CASES) assert.ok(c.intent || c.cites || c.has || c.hasNot || c.ticket !== undefined || c.lang || c.otherCustomersOrder, c.id);
});
