// Delivery phone numbers (D-106): an Indian mobile number, stored as 10 digits.

/** The 10-digit mobile number inside what was typed (spaces, dashes, +91, 91 and a leading 0 are allowed), or null. */
export function normalisePhone(input: string): string | null {
  let d = input.replace(/[\s\-().]/g, "");
  if (d.startsWith("+")) d = d.slice(1);
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  else if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? d : null;
}

/** The problem with a typed number, in plain words, or null when it is fine. */
export function phoneProblem(input: string): string | null {
  if (!input.trim()) return "Please enter a phone number for the delivery.";
  return normalisePhone(input) ? null : "Please enter a 10-digit mobile number, for example 98765 43210.";
}

/** 98765 43210, for display. */
export const formatPhone = (digits: string): string => (digits.length === 10 ? `${digits.slice(0, 5)} ${digits.slice(5)}` : digits);
