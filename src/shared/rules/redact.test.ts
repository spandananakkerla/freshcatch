import assert from "node:assert/strict";
import test from "node:test";
import { CARD_REMOVED, redactCardNumbers } from "./redact";

test("card numbers are removed, with or without spaces or dashes", () => {
  assert.equal(redactCardNumbers("my card is 4111111111111111 ok"), `my card is ${CARD_REMOVED} ok`);
  assert.equal(redactCardNumbers("4111 1111 1111 1111"), CARD_REMOVED);
  assert.equal(redactCardNumbers("4000-0000-0000-0002 declined"), `${CARD_REMOVED} declined`);
  assert.equal(redactCardNumbers("card 4111 1111 1111 1112 (typo)"), `card ${CARD_REMOVED} (typo)`);
  assert.equal(redactCardNumbers("a 15 digit one 378282246310005"), `a 15 digit one ${CARD_REMOVED}`);
});

test("two cards in one message are both removed", () => {
  assert.equal(redactCardNumbers("4111111111111111 and 5500005555555559"), `${CARD_REMOVED} and ${CARD_REMOVED}`);
});

test("order numbers, phone numbers, pincodes and prices are left alone", () => {
  for (const s of ["where is order 250", "call 9876543210", "pincode 500001", "Rs 1,299 for 2 kg", "TKT-81", "12/30 cvv 123", "order 12345678"]) assert.equal(redactCardNumbers(s), s, s);
});

test("a number of 20 or more digits is not treated as a card", () => {
  const long = "12345678901234567890";
  assert.equal(redactCardNumbers(long), long);
});

test("plain text and empty text pass through", () => {
  assert.equal(redactCardNumbers(""), "");
  assert.equal(redactCardNumbers("my chicken smells bad"), "my chicken smells bad");
});
