import assert from "node:assert/strict";
import test from "node:test";
import { maskAddress, maskEmail, maskPhone } from "./mask";

test("an email keeps its first letter and its domain", () => {
  assert.equal(maskEmail("customer@freshcatch.test"), "c••••••@freshcatch.test");
  assert.equal(maskEmail("ab@x.com"), "a••@x.com");
  assert.equal(maskEmail(null), "");
});

test("a phone number keeps its last four digits", () => {
  assert.equal(maskPhone("9876543210"), "••••••3210");
  assert.equal(maskPhone("123"), "••••");
  assert.equal(maskPhone(null), "");
});

test("an address is hidden entirely", () => {
  assert.equal(maskAddress("Flat 12, Test Heights"), "••••••••");
  assert.equal(maskAddress(""), "");
});

test("a masked value never contains the hidden part", () => {
  assert.ok(!maskEmail("priya.sharma@example.com").includes("riya"));
  assert.ok(!maskPhone("9876543210").includes("98765"));
});
