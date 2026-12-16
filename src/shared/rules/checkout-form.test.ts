import assert from "node:assert/strict";
import test from "node:test";
import { checkCheckoutForm } from "./checkout-form";

const now = new Date("2026-12-16T00:00:00Z");
const goodCard = { name: "A Person", number: "4111 1111 1111 1111", expiry: "12/30", cvv: "123" };

test("a complete form has no problems", () => {
  assert.deepEqual(checkCheckoutForm({ slotChosen: true, phone: "98765 43210", newAddress: { line1: "12 Main Road", city: "Pune", pincode: "411001" }, card: goodCard }, now), []);
  assert.deepEqual(checkCheckoutForm({ slotChosen: true, phone: "9876543210", newAddress: null, card: null }, now), []);
});

test("every missing value is named, next to its field", () => {
  const fields = checkCheckoutForm({ slotChosen: false, phone: "123", newAddress: { line1: "", city: "", pincode: "12" }, card: { name: "", number: "", expiry: "", cvv: "" } }, now).map((p) => p.field);
  assert.deepEqual(fields, ["phone", "line1", "city", "pincode", "slot", "cardName", "cardNumber", "cardExpiry", "cardCvv"]);
});

test("bad card number and past expiry are caught", () => {
  const f = (card: typeof goodCard) => checkCheckoutForm({ slotChosen: true, phone: "9876543210", newAddress: null, card }, now).map((p) => p.field);
  assert.deepEqual(f({ ...goodCard, number: "4111 1111 1111 1112" }), ["cardNumber"]);
  assert.deepEqual(f({ ...goodCard, expiry: "01/25" }), ["cardExpiry"]);
});
