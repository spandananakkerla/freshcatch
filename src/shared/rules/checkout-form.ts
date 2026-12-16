// What must be filled in before the checkout form is sent to the server (D-090): every missing or malformed
// value is reported next to its field on the page, so the server is only asked when the form is complete.
import { expiryValid, luhnValid } from "@/shared/rules/payment";
import { phoneProblem } from "@/shared/rules/phone";

export type CheckoutField = "phone" | "slot" | "line1" | "city" | "pincode" | "cardName" | "cardNumber" | "cardExpiry" | "cardCvv";
export interface FieldProblem { field: CheckoutField; message: string }

export interface CheckoutFormValues {
  slotChosen: boolean;
  phone: string; // the number for the delivery, always required
  /** null when a saved address is chosen: it was checked when it was saved. */
  newAddress: { line1: string; city: string; pincode: string } | null;
  card: { name: string; number: string; expiry: string; cvv: string } | null; // null when the method is not a card
}

export function checkCheckoutForm(v: CheckoutFormValues, now: Date = new Date()): FieldProblem[] {
  const out: FieldProblem[] = [];
  const ph = phoneProblem(v.phone);
  if (ph) out.push({ field: "phone", message: ph });
  if (v.newAddress) {
    const a = v.newAddress;
    if (a.line1.trim().length < 3) out.push({ field: "line1", message: "Please enter your house, flat and street." });
    if (!a.city.trim()) out.push({ field: "city", message: "Please enter your city." });
    if (!/^\d{6}$/.test(a.pincode.trim())) out.push({ field: "pincode", message: "Please enter a 6-digit pincode." });
  }
  if (!v.slotChosen) out.push({ field: "slot", message: "Please choose a delivery slot." });
  if (v.card) {
    const c = v.card;
    const digits = c.number.replace(/\D/g, "");
    if (!c.name.trim()) out.push({ field: "cardName", message: "Please enter the name on the card." });
    if (!digits) out.push({ field: "cardNumber", message: "Please enter the card number." });
    else if (!luhnValid(digits)) out.push({ field: "cardNumber", message: "That card number does not look right. Please check it." });
    if (!c.expiry.trim()) out.push({ field: "cardExpiry", message: "Please enter the expiry as MM/YY." });
    else if (!expiryValid(c.expiry, now)) out.push({ field: "cardExpiry", message: "That expiry date is not valid. Use MM/YY, in the future." });
    if (!/^\d{3,4}$/.test(c.cvv)) out.push({ field: "cardCvv", message: "Please enter the 3 or 4 digit CVV." });
  }
  return out;
}
