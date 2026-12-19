import assert from "node:assert/strict";
import test from "node:test";
import { CHAT_REPEAT_ALLOWED, COMMENT_REPEAT_ALLOWED, isTooRepetitive, normaliseForRepeat, repeatCount } from "./spam";

test("messages are compared ignoring case, spacing and punctuation", () => {
  assert.equal(normaliseForRepeat("  Where is MY  order?! "), "where is my order");
  assert.equal(repeatCount(["where is my order", "hello"], "Where is my order??"), 1);
  assert.equal(repeatCount(["नमस्ते"], "नमस्ते!"), 1, "other scripts compare too");
});

test("chat allows one retry of the same message and refuses the third", () => {
  const sent = ["hi"];
  assert.equal(isTooRepetitive(sent, "hi", CHAT_REPEAT_ALLOWED), false, "second time is fine");
  assert.equal(isTooRepetitive(["hi", "Hi!"], "hi", CHAT_REPEAT_ALLOWED), true, "third time is refused");
});

test("a ticket comment identical to an earlier one is refused", () => {
  assert.equal(isTooRepetitive([], "Any update?", COMMENT_REPEAT_ALLOWED), false);
  assert.equal(isTooRepetitive(["any update"], "Any update?", COMMENT_REPEAT_ALLOWED), true);
  assert.equal(isTooRepetitive(["any update"], "Any news on this?", COMMENT_REPEAT_ALLOWED), false);
});

test("empty or punctuation-only text is never counted as a repeat", () => {
  assert.equal(repeatCount(["???", ""], "!!!"), 0);
});
