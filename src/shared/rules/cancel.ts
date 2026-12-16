// When and how a customer may cancel their own order (D-093).
// Allowed until the store starts preparing it: fresh fish and meat are cut to order and cannot be resold.
import type { OrderStatusKey } from "@/shared/order-labels";

export const CANCEL_REASONS = [
  "Changed my mind",
  "Ordered by mistake",
  "Wrong address",
  "Delivery time does not suit",
  "Found a better price",
  "Other",
] as const;
export type CancelReason = (typeof CANCEL_REASONS)[number];

export const customerCanCancel = (status: OrderStatusKey): boolean => status === "PLACED" || status === "CONFIRMED";

/** Why the reason cannot be accepted (in plain words), or null. "Other" needs a few words of explanation. */
export function cancelReasonProblem(reason: string, detail: string): string | null {
  if (!(CANCEL_REASONS as readonly string[]).includes(reason)) return "Please choose a reason for cancelling.";
  if (reason === "Other" && detail.trim().length < 3) return "Please tell us a little more, in a few words.";
  return null;
}

/** The text saved in the order history. */
export const cancelNote = (reason: string, detail: string): string =>
  `Cancelled by you: ${reason === "Other" ? detail.trim().slice(0, 120) : reason}`;
