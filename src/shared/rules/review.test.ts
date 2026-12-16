import assert from "node:assert/strict";
import test from "node:test";
import { checkReview, cleanReviewText, displayName, summariseRatings } from "./review";

test("a rating from 1 to 5 is required; text is optional but not too short or long", () => {
  assert.deepEqual(checkReview({ rating: 5, text: "" }), {});
  assert.deepEqual(checkReview({ rating: 4, text: "Fresh and cut evenly." }), {});
  assert.ok(checkReview({ rating: 0, text: "" }).rating);
  assert.ok(checkReview({ rating: 6, text: "" }).rating);
  assert.ok(checkReview({ rating: 3.5, text: "" }).rating);
  assert.ok(checkReview({ rating: 3, text: "ok" }).text);
  assert.ok(checkReview({ rating: 3, text: "x".repeat(501) }).text);
});

test("review text is cleaned but never treated as HTML", () => {
  assert.equal(cleanReviewText("  Great\u0000   fish \t today  "), "Great fish today");
  assert.equal(cleanReviewText("<b>bold</b>"), "<b>bold</b>"); // kept as text; React escapes it on the page
});

test("only a first name and last initial are shown", () => {
  assert.equal(displayName("Rajini Naidu"), "Rajini N.");
  assert.equal(displayName("Asha"), "Asha");
  assert.equal(displayName("  Vikram  Kumar  Singh "), "Vikram S.");
  assert.equal(displayName("   "), "A customer");
});

test("average and spread of ratings", () => {
  assert.deepEqual(summariseRatings([]), { count: 0, average: 0, distribution: [0, 0, 0, 0, 0] });
  const s = summariseRatings([5, 5, 4, 3]);
  assert.equal(s.count, 4);
  assert.equal(s.average, 4.3);
  assert.deepEqual(s.distribution, [0, 0, 1, 1, 2]);
});
