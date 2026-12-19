import assert from "node:assert/strict";
import test from "node:test";
import { teamChangeProblem, type TeamChange } from "./team";

const base: TeamChange = { actorId: 1, actorIsOwner: true, targetId: 2, targetIsOwner: false, ownerCount: 2, newIsOwner: false, storeCount: 1 };

test("an owner may give another account a role with a store", () => {
  assert.equal(teamChangeProblem(base), null);
});

test("everyone except an owner needs a store", () => {
  assert.match(teamChangeProblem({ ...base, storeCount: 0 }) ?? "", /at least one store/);
  assert.equal(teamChangeProblem({ ...base, newIsOwner: true, storeCount: 0 }), null);
});

test("nobody changes their own role or stores", () => {
  assert.match(teamChangeProblem({ ...base, targetId: 1, targetIsOwner: true }) ?? "", /your own role/);
  assert.match(teamChangeProblem({ ...base, targetId: 1, newIsOwner: null }) ?? "", /your own role/);
});

test("only an owner may give, change or remove the Owner role", () => {
  assert.match(teamChangeProblem({ ...base, actorIsOwner: false, newIsOwner: true }) ?? "", /Only an owner/);
  assert.match(teamChangeProblem({ ...base, actorIsOwner: false, targetIsOwner: true, newIsOwner: false }) ?? "", /Only an owner/);
  assert.equal(teamChangeProblem({ ...base, actorIsOwner: false }), null, "a non-owner may still manage non-owner roles");
});

test("the last owner cannot be lowered or removed", () => {
  assert.match(teamChangeProblem({ ...base, targetIsOwner: true, ownerCount: 1, newIsOwner: false }) ?? "", /at least one owner/);
  assert.match(teamChangeProblem({ ...base, targetIsOwner: true, ownerCount: 1, newIsOwner: null, storeCount: 0 }) ?? "", /at least one owner/);
});

test("an owner can be lowered or removed when another owner remains", () => {
  assert.equal(teamChangeProblem({ ...base, targetIsOwner: true, ownerCount: 2, newIsOwner: false }), null);
  assert.equal(teamChangeProblem({ ...base, targetIsOwner: true, ownerCount: 2, newIsOwner: null, storeCount: 0 }), null);
});

test("removing a non-owner needs no store", () => {
  assert.equal(teamChangeProblem({ ...base, newIsOwner: null, storeCount: 0 }), null);
});
