import assert from "node:assert/strict";
import test from "node:test";
import { cancelNote, cancelReasonProblem, customerCanCancel } from "./cancel";

test("a customer may cancel only before the store starts preparing the order", () => {
  assert.equal(customerCanCancel("PLACED"), true);
  assert.equal(customerCanCancel("CONFIRMED"), true);
  for (const s of ["PACKING", "PACKED", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"] as const) assert.equal(customerCanCancel(s), false, s);
});

test("a reason from the list is required; Other needs a few words", () => {
  assert.notEqual(cancelReasonProblem("", ""), null);
  assert.notEqual(cancelReasonProblem("Because", ""), null);
  assert.equal(cancelReasonProblem("Wrong address", ""), null);
  assert.notEqual(cancelReasonProblem("Other", "  "), null);
  assert.equal(cancelReasonProblem("Other", "Guests cancelled"), null);
});

test("the saved note names who cancelled and why", () => {
  assert.equal(cancelNote("Wrong address", ""), "Cancelled by you: Wrong address");
  assert.equal(cancelNote("Other", " Guests cancelled "), "Cancelled by you: Guests cancelled");
});
