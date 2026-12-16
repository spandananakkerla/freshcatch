import assert from "node:assert/strict";
import test from "node:test";
import { checkSummary, ruleBasedSummary } from "./review-summary";

const happy = [
  { rating: 5, text: "Really fresh, firm fish. Cut into even pieces exactly as I asked." },
  { rating: 4, text: "Good size and fresh. Delivery was on time and it was cold when it arrived." },
  { rating: 5, text: "Cleaned and scaled perfectly. Fresh and delivered on time." },
  { rating: 5, text: "Fresh and well cut, delivery was quick." },
];

test("a happy set of reviews gives praise tags and passes the format check", () => {
  const r = ruleBasedSummary(happy);
  assert.equal(checkSummary(r), null);
  assert.ok(r.tags.includes("Freshness: great"), r.tags.join(" | "));
  assert.match(r.summary, /4\.8 out of 5/);
  assert.match(r.summary, /4 of 4/);
});

test("complaints show up as a concern and as an honest tag", () => {
  const r = ruleBasedSummary([
    { rating: 3, text: "Fresh fish but the pieces were uneven in size." },
    { rating: 3, text: "Cut was uneven, some thin pieces. Fresh though." },
    { rating: 4, text: "Fresh and cold, good quality." },
  ]);
  assert.equal(checkSummary(r), null);
  assert.ok(r.tags.some((t) => t.startsWith("Cut:") && /uneven/.test(t)), r.tags.join(" | "));
  assert.match(r.summary, /less happy with the cut/);
});

test("reviews with little text still give a valid summary", () => {
  const r = ruleBasedSummary([{ rating: 5, text: null }, { rating: 4, text: null }, { rating: 5, text: "" }]);
  assert.equal(checkSummary(r), null);
  assert.ok(r.tags.length >= 3 && r.tags.length <= 4);
});

test("the format check rejects what the page must never show", () => {
  const ok = { summary: "A good product. Customers like it.", tags: ["Freshness: great", "Cut: even", "Value: fair"] };
  assert.equal(checkSummary(ok), null);
  assert.notEqual(checkSummary({ ...ok, summary: "One sentence only." }), null);
  assert.notEqual(checkSummary({ ...ok, summary: "A. B. C. D." }), null);
  assert.notEqual(checkSummary({ ...ok, tags: ["a: b", "c: d"] }), null);
  assert.notEqual(checkSummary({ ...ok, tags: ["Great", "Cut: even", "Value: fair"] }), null);
  assert.notEqual(checkSummary({ ...ok, summary: "Nice <b>fish</b>. Really." }), null);
});
