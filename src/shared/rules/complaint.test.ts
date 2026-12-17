import assert from "node:assert/strict";
import test from "node:test";
import { ORDER_ASK, checkComplaint, readFollowUp, complaintProduct } from "./complaint";

const ASK = "Sorry. Which order is this about?\n• #412, 16 Dec: Broiler Chicken (Curry cut)\nPlease tell me the order number.";
const ASK_TWO = "Sorry. Which order is this about?\n• #412, 16 Dec: A\n• #409, 15 Dec: B";

test("a complaint with no order is checked first, not ticketed", () => {
  for (const m of ["Mera chicken ganda smell kar raha hai", "my chicken smells bad", "the fish was rotten", "my delivery was late"]) assert.equal(checkComplaint(m).action, "ask", m);
  assert.deepEqual(checkComplaint("Mera chicken ganda smell kar raha hai"), { action: "ask", illness: false, product: "CHICKEN" });
});

test("a complaint that names the order is ticketed straight away", () => {
  assert.deepEqual(checkComplaint("order #412 chicken smells bad"), { action: "ticket", illness: false, orderId: 412 });
});

test("an illness remark with no link to FreshCatch gets no ticket", () => {
  for (const m of ["I felt sick yesterday", "I have a stomach ache", "my child is ill"]) assert.equal(checkComplaint(m).action, "generic-illness", m);
});

test("an illness linked to an order is asked about (order, when, storage), then ticketed", () => {
  assert.equal(checkComplaint("I got sick after eating the chicken I ordered").action, "ask");
  assert.equal(checkComplaint("I felt sick after eating the chicken from my order").action, "ask");
  assert.equal(checkComplaint("order 412 chicken made me sick").action, "ask"); // storage still unknown
  assert.deepEqual(checkComplaint("order 412 chicken made me sick, it was kept in the fridge"), { action: "ticket", illness: true, orderId: 412 });
  assert.equal((checkComplaint("order 412 chicken made me sick") as { illness: boolean }).illness, true);
});

test("things that are not complaints are left alone", () => {
  for (const m of ["Do you have chicken in stock?", "where is my order", "hello", "can I order for tomorrow"]) assert.equal(checkComplaint(m).action, "none", m);
});

test("the answer to the question is recognised only right after the question", () => {
  assert.deepEqual(readFollowUp("order 412, kept in fridge", ASK), { kind: "order", orderId: 412 });
  assert.deepEqual(readFollowUp("412 delivered yesterday", ASK), { kind: "order", orderId: 412 });
  assert.deepEqual(readFollowUp("yes", ASK), { kind: "order", orderId: 412 });
  assert.deepEqual(readFollowUp("haan", ASK), { kind: "order", orderId: 412 });
  assert.deepEqual(readFollowUp("yes", ASK_TWO), { kind: "ambiguous" });
  assert.deepEqual(readFollowUp("no", ASK), { kind: "no" });
  assert.deepEqual(readFollowUp("not sure, just raise a ticket", ASK), { kind: "unsure" });
  assert.deepEqual(readFollowUp("pata nahi", ASK), { kind: "unsure" });
  assert.deepEqual(readFollowUp("do you sell eggs?", ASK), { kind: "not-a-follow-up" });
  assert.deepEqual(readFollowUp("yes", "Order #412 is delivered."), { kind: "not-a-follow-up" });
  assert.deepEqual(readFollowUp("order 412", undefined), { kind: "not-a-follow-up" });
});

test("the product is found in English, Hinglish and Hindi", () => {
  assert.equal(complaintProduct("mera chicken ganda hai"), "CHICKEN");
  assert.equal(complaintProduct("machhli kharab hai"), "FISH");
  assert.equal(complaintProduct("tiger prawns smell"), "PRAWNS");
  assert.equal(complaintProduct("the order was late"), null);
});

test("the answer to Jinn's order question is recognised in each language", () => {
  const one = "I can see one order on your account: #412, placed on 16 Dec (Chicken). Is this the order you are asking about? Please reply yes, or tell me the order number.";
  const many = "You have 3 orders on your account. Which order number do you mean? You can find it on your orders page.";
  assert.deepEqual(readFollowUp("yes", one, ORDER_ASK), { kind: "order", orderId: 412 });
  assert.deepEqual(readFollowUp("haan", one, ORDER_ASK), { kind: "order", orderId: 412 });
  assert.deepEqual(readFollowUp("no", one, ORDER_ASK), { kind: "no" });
  assert.deepEqual(readFollowUp("order 409", many, ORDER_ASK), { kind: "order", orderId: 409 });
  assert.deepEqual(readFollowUp("409", many, ORDER_ASK), { kind: "order", orderId: 409 });
  assert.deepEqual(readFollowUp("yes", many, ORDER_ASK), { kind: "ambiguous" });
  assert.deepEqual(readFollowUp("yes", "Order #412 is delivered.", ORDER_ASK), { kind: "not-a-follow-up" });
  for (const a of ["Kya aap isi order ke baare mein puch rahe hain?", "Aap kaun sa order number puch rahe hain?", "क्या आप इसी ऑर्डर के बारे में पूछ रहे हैं?", "आप कौन सा ऑर्डर नंबर पूछ रहे हैं?"]) assert.equal(ORDER_ASK.test(a), true, a);
});
