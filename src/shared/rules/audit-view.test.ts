import assert from "node:assert/strict";
import test from "node:test";
import { auditChanges, auditLabel, auditLink, entityLabel, fieldLabel, formatAuditValue } from "./audit-view";

test("actions have plain labels, and an unknown action is made readable", () => {
  assert.equal(auditLabel("STOCK_RECEIVE"), "Stock received");
  assert.equal(auditLabel("SOMETHING_NEW"), "Something new");
});

test("field names and values are shown in words", () => {
  assert.equal(fieldLabel("pricePerKgPaise"), "Price per kg");
  assert.equal(fieldLabel("onHandG"), "On hand");
  assert.equal(formatAuditValue("pricePerKgPaise", 42000), "₹420");
  assert.equal(formatAuditValue("grams", 10000), "10 kg");
  assert.equal(formatAuditValue("active", true), "Yes");
  assert.equal(formatAuditValue("note", ""), null);
});

test("a status change shows from and to", () => {
  assert.deepEqual(auditChanges({ status: "IN_PROGRESS" }, { status: "RESOLVED" }), [{ field: "Status", from: "IN_PROGRESS", to: "RESOLVED" }]);
});

test("a new record has no before: every value is listed as set", () => {
  const c = auditChanges(null, { grams: 10000, storeId: 1, productId: 1 });
  assert.deepEqual(c, [{ field: "Grams", from: null, to: "10 kg" }]);
});

test("unchanged fields and database-only fields in the before record are left out", () => {
  const before = { id: 11, name: "Basa Fillet", updatedAt: "2026-12-17", imageId: 3, active: true, cuts: [{ id: 22, cut: "BONELESS", pricePerKgPaise: 42000, yieldPercent: 85 }] };
  const after = { name: "Basa Fillet", active: true, cuts: [{ cut: "BONELESS", pricePerKgPaise: 45000, yieldPercent: 85 }] };
  assert.deepEqual(auditChanges(before, after), [{ field: "cuts › BONELESS › Price per kg", from: "₹420", to: "₹450" }]);
});

test("an edit with nothing changed gives no changes", () => {
  assert.deepEqual(auditChanges({ status: "PLACED" }, { status: "PLACED" }), []);
});

test("a link and a label for the thing that was changed", () => {
  assert.equal(auditLink("Order", "413"), "/admin/orders/413");
  assert.equal(auditLink("Batch", "5"), null);
  assert.equal(entityLabel("SupportTicket", "127"), "Ticket TKT-127");
  assert.equal(entityLabel("CategorySetting", "PRAWNS"), "Category prawns");
});
