import assert from "node:assert/strict";
import test from "node:test";
import { teamChangeProblem, type TeamChange } from "./team";

const base: TeamChange = { actorId: 1, targetId: 2, targetIsHead: false, headCount: 2, newLevel: "STORE", storeCount: 1 };

test("a head admin may make another account a store admin with a store", () => {
  assert.equal(teamChangeProblem(base), null);
});

test("a store admin needs at least one store", () => {
  assert.match(teamChangeProblem({ ...base, storeCount: 0 }) ?? "", /at least one store/);
});

test("a head admin may be made one more head admin with no store", () => {
  assert.equal(teamChangeProblem({ ...base, newLevel: "HEAD", storeCount: 0 }), null);
});

test("nobody lowers or removes their own access", () => {
  assert.match(teamChangeProblem({ ...base, targetId: 1, targetIsHead: true, newLevel: "STORE" }) ?? "", /your own access/);
  assert.match(teamChangeProblem({ ...base, targetId: 1, targetIsHead: true, newLevel: null }) ?? "", /your own access/);
});

test("the last head admin cannot be lowered or removed", () => {
  assert.match(teamChangeProblem({ ...base, targetIsHead: true, headCount: 1, newLevel: "STORE" }) ?? "", /at least one head admin/);
  assert.match(teamChangeProblem({ ...base, targetIsHead: true, headCount: 1, newLevel: null }) ?? "", /at least one head admin/);
});

test("a head admin can be lowered or removed when another head admin remains", () => {
  assert.equal(teamChangeProblem({ ...base, targetIsHead: true, headCount: 2, newLevel: "STORE" }), null);
  assert.equal(teamChangeProblem({ ...base, targetIsHead: true, headCount: 2, newLevel: null, storeCount: 0 }), null);
});

test("removing a store admin needs no store", () => {
  assert.equal(teamChangeProblem({ ...base, newLevel: null, storeCount: 0 }), null);
});
