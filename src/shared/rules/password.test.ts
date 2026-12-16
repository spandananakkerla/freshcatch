import assert from "node:assert/strict";
import test from "node:test";
import { passwordProblem, passwordStrength } from "./password";
import { checkSignup } from "./signup";

test("too short is refused with a helpful message", () => {
  assert.match(passwordProblem("abc") ?? "", /at least 10/);
  assert.match(passwordProblem("123") ?? "", /at least 10/);
});

test("common, repeated and sequential passwords are refused", () => {
  for (const pw of ["1234567890", "password123", "Password1234!", "qwertyuiop", "aaaaaaaaaa", "abcdefghij", "0987654321", "FreshCatch123", "iloveyou2024"]) {
    assert.notEqual(passwordProblem(pw), null, pw);
  }
});

test("good passwords pass, with no forced symbols or capitals", () => {
  for (const pw of ["correct horse battery", "tulip-river-brass-moon", "mangoes in december", "k9#Vq2!xLm7p"]) {
    assert.equal(passwordProblem(pw), null, pw);
  }
});

test("a password with the person's name or email is refused", () => {
  assert.match(passwordProblem("spandana-secret-1", { name: "Spandana N" }) ?? "", /name or email/);
  assert.match(passwordProblem("meera.nair-is-here", { email: "meera.nair@x.com" }) ?? "", /name or email/);
});

test("too long is refused", () => {
  assert.match(passwordProblem("a1b2".repeat(20)) ?? "", /64 characters or fewer/);
});

test("strength is only a hint and grows with length", () => {
  assert.equal(passwordStrength("tulipriver"), "Okay");
  assert.equal(passwordStrength("tulip river brass"), "Strong");
});

test("checkSignup names each problem field once", () => {
  assert.deepEqual(Object.keys(checkSignup({ name: "", email: "nope", password: "123" })), ["name", "email", "password"]);
  assert.deepEqual(checkSignup({ name: "Meera Nair", email: "meera@example.com", password: "tulip-river-brass-moon" }), {});
});
