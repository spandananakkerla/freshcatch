import assert from "node:assert/strict";
import test from "node:test";
import { PAGE_MAX, pageLimit } from "./paging";

test("a list starts with one step and grows in whole steps", () => {
  assert.equal(pageLimit(undefined), 10);
  assert.equal(pageLimit("10"), 10);
  assert.equal(pageLimit("20"), 20);
  assert.equal(pageLimit("23"), 30);
  assert.equal(pageLimit(undefined, 25), 25);
  assert.equal(pageLimit("50", 25), 50);
});

test("nonsense or huge limits are tamed", () => {
  assert.equal(pageLimit("abc"), 10);
  assert.equal(pageLimit("-5"), 10);
  assert.equal(pageLimit("0"), 10);
  assert.equal(pageLimit("999999"), PAGE_MAX);
});
