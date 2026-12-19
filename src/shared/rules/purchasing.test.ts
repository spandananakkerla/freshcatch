import assert from "node:assert/strict";
import test from "node:test";
import { dueDate, invoiceMatch, invoiceProblem, invoiceState, poStatus, purchaseOrderProblem, receivedValuePaise } from "./purchasing";

const D = (s: string) => new Date(`${s}T00:00:00Z`);

test("an order moves from ordered to part received to received as stock comes in", () => {
  assert.equal(poStatus("ORDERED", [{ orderedG: 20000, receivedG: 0 }, { orderedG: 10000, receivedG: 0 }]), "ORDERED");
  assert.equal(poStatus("ORDERED", [{ orderedG: 20000, receivedG: 20000 }, { orderedG: 10000, receivedG: 0 }]), "PART_RECEIVED");
  assert.equal(poStatus("PART_RECEIVED", [{ orderedG: 20000, receivedG: 20000 }, { orderedG: 10000, receivedG: 10500 }]), "RECEIVED");
  assert.equal(poStatus("CANCELLED", [{ orderedG: 1000, receivedG: 1000 }]), "CANCELLED");
  assert.equal(poStatus("ORDERED", []), "ORDERED");
});

test("what has been received is valued at the agreed price", () => {
  assert.equal(receivedValuePaise([{ receivedG: 20000, agreedCostPerKgPaise: 18500 }, { receivedG: 1500, agreedCostPerKgPaise: 40000 }]), 370000 + 60000);
});

test("an order needs sensible lines", () => {
  const ok = { productId: 1, orderedG: 20000, agreedCostPerKgPaise: 18500 };
  assert.equal(purchaseOrderProblem([ok]), null);
  assert.match(purchaseOrderProblem([]) ?? "", /at least one/);
  assert.match(purchaseOrderProblem([ok, ok]) ?? "", /only once/);
  assert.match(purchaseOrderProblem([{ ...ok, orderedG: 100 }]) ?? "", /0.5 kg/);
  assert.match(purchaseOrderProblem([{ ...ok, agreedCostPerKgPaise: 5 }]) ?? "", /Rs 1/);
});

test("the due date is the invoice date plus the terms", () => {
  assert.equal(dueDate(D("2026-12-19"), 7).toISOString().slice(0, 10), "2026-12-26");
  assert.equal(dueDate(D("2026-12-19"), 0).toISOString().slice(0, 10), "2026-12-19");
});

test("an invoice is paid, overdue, due soon or not due yet", () => {
  const today = D("2026-12-19");
  assert.equal(invoiceState(D("2026-12-01"), D("2026-12-05"), today), "PAID");
  assert.equal(invoiceState(D("2026-12-18"), null, today), "OVERDUE");
  assert.equal(invoiceState(D("2026-12-19"), null, today), "DUE_SOON");
  assert.equal(invoiceState(D("2026-12-26"), null, today), "DUE_SOON");
  assert.equal(invoiceState(D("2026-12-27"), null, today), "OPEN");
});

test("an invoice far from what was received is flagged", () => {
  assert.deepEqual(invoiceMatch(430000, 430000), { differencePaise: 0, flagged: false });
  assert.equal(invoiceMatch(430500, 430000).flagged, false, "Rs 5 is within the allowance");
  assert.equal(invoiceMatch(436000, 430000).flagged, true, "Rs 60 is over 1%");
  assert.equal(invoiceMatch(400000, 430000).flagged, true, "less is flagged too");
  assert.equal(invoiceMatch(5000, 3000).flagged, true, "on a small order the allowance is Rs 10");
});

test("an invoice needs a number, a total, and a GST that fits in it", () => {
  assert.equal(invoiceProblem({ number: "INV-77", amountPaise: 430000, gstPaise: 0 }), null);
  assert.match(invoiceProblem({ number: " ", amountPaise: 430000, gstPaise: 0 }) ?? "", /invoice number/);
  assert.match(invoiceProblem({ number: "1", amountPaise: 50, gstPaise: 0 }) ?? "", /total/);
  assert.match(invoiceProblem({ number: "1", amountPaise: 1000, gstPaise: 2000 }) ?? "", /GST/);
});
