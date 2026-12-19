import assert from "node:assert/strict";
import test from "node:test";
import { ALL_PERMISSIONS, PAGE_PERMISSION, PERMISSIONS, SENSITIVE, SYSTEM_ROLES, can, customRoleProblem, parseRoleRef, resolvePermissions, roleKeyForOldLevel } from "./permissions";

test("every built-in role holds only keys that exist, and the Owner holds all", () => {
  for (const r of SYSTEM_ROLES) for (const p of r.permissions) assert.ok(p in PERMISSIONS, `${r.key} has unknown key ${p}`);
  assert.deepEqual([...SYSTEM_ROLES.find((r) => r.key === "owner")!.permissions].sort(), [...ALL_PERMISSIONS].sort());
});

test("sensitive keys and page keys exist", () => {
  for (const p of SENSITIVE) assert.ok(p in PERMISSIONS, p);
  for (const p of Object.values(PAGE_PERMISSION)) if (p) assert.ok(p in PERMISSIONS, p);
});

test("only the Owner holds team.manage and settings.edit among the built-in roles", () => {
  for (const r of SYSTEM_ROLES.filter((x) => x.key !== "owner")) { assert.ok(!r.permissions.includes("team.manage"), r.key); assert.ok(!r.permissions.includes("settings.edit"), r.key); }
});

test("only the Owner may read one-time links in the Outbox", () => {
  for (const r of SYSTEM_ROLES.filter((x) => x.key !== "owner")) assert.ok(!r.permissions.includes("outbox.secrets"), r.key);
});

test("the Store operator can do exactly what a store admin could before roles (D-188)", () => {
  const p = resolvePermissions({ roleKey: "operator", customPermissions: null, oldLevel: "STORE" });
  for (const k of ["orders.view", "orders.update", "orders.cancel", "stock.view", "stock.adjust", "customers.view", "tickets.view", "tickets.reply"]) assert.ok(can(p, k), k);
  for (const k of ["products.edit", "categories.edit", "settings.edit", "chats.view", "activity.view", "team.manage", "scope.all_stores"]) assert.ok(!can(p, k), k);
});

test("an admin with no role falls back to the old level", () => {
  assert.equal(roleKeyForOldLevel("HEAD"), "owner");
  assert.equal(roleKeyForOldLevel("STORE"), "operator");
  assert.equal(resolvePermissions({ roleKey: null, customPermissions: null, oldLevel: "HEAD" }).length, ALL_PERMISSIONS.length);
  assert.ok(!can(resolvePermissions({ roleKey: null, customPermissions: null, oldLevel: "STORE" }), "products.edit"));
  assert.equal(resolvePermissions({ roleKey: "nonsense", customPermissions: null, oldLevel: "STORE" }).includes("team.manage"), false);
});

test("a custom role's permissions win, and unknown keys are ignored", () => {
  const p = resolvePermissions({ roleKey: "owner", customPermissions: ["orders.view", "made.up"], oldLevel: "HEAD" });
  assert.deepEqual(p, ["orders.view"]);
});

test("role references parse", () => {
  assert.deepEqual(parseRoleRef("manager"), { kind: "system", key: "manager" });
  assert.deepEqual(parseRoleRef("custom:12"), { kind: "custom", id: 12 });
  assert.equal(parseRoleRef("custom:abc"), null);
  assert.equal(parseRoleRef("root"), null);
});

test("a custom role needs a fresh name and at least one real permission", () => {
  const ok = { name: "Night packer", permissions: ["orders.view"], takenNames: [] as string[] };
  assert.equal(customRoleProblem(ok), null);
  assert.match(customRoleProblem({ ...ok, name: "a" }) ?? "", /2 to 40/);
  assert.match(customRoleProblem({ ...ok, name: "manager" }) ?? "", /already exists/);
  assert.match(customRoleProblem({ ...ok, takenNames: ["night packer"] }) ?? "", /already exists/);
  assert.match(customRoleProblem({ ...ok, permissions: [] }) ?? "", /at least one/);
  assert.match(customRoleProblem({ ...ok, permissions: ["nope"] }) ?? "", /does not exist/);
});
