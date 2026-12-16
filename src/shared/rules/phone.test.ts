import assert from "node:assert/strict";
import test from "node:test";
import { formatPhone, normalisePhone, phoneProblem } from "./phone";

test("Indian mobile numbers are read from the common ways of typing them", () => {
  for (const v of ["9876543210", "98765 43210", "98765-43210", "+91 98765 43210", "919876543210", "09876543210", "(98765) 43210"]) assert.equal(normalisePhone(v), "9876543210", v);
});

test("anything else is refused with a plain message", () => {
  for (const v of ["", "12345", "5876543210", "98765432", "98765432101234", "abcdefghij", "0000000000"]) assert.notEqual(phoneProblem(v), null, v);
  assert.equal(phoneProblem("98765 43210"), null);
  assert.match(phoneProblem("")!, /enter a phone number/);
});

test("display", () => {
  assert.equal(formatPhone("9876543210"), "98765 43210");
});
