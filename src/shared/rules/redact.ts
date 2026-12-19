// Keeps card numbers out of anything we store from chat and support text (D-185).
// A run of 13 to 19 digits, with single spaces or dashes between them, looks like a card number and is replaced before the
// text is used or saved. Luhn is not required: a card number typed with one wrong digit is still a card number.
// Shorter numbers (order numbers, 10-digit phone numbers, pincodes) are left alone.
export const CARD_REMOVED = "[card number removed]";

const CARD_LIKE = /(?<!\d)\d(?:[ -]?\d){12,18}(?!\d)/g;

export function redactCardNumbers(text: string): string {
  return text.replace(CARD_LIKE, CARD_REMOVED);
}
