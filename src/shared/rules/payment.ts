// Fake payment rules (D-015, D-023). No real money moves and card numbers are never stored.
export const WALLET_PROVIDERS = ["GPAY", "PHONEPE", "PAYTM", "BHIM"] as const;
export const BANKS = ["HDFC", "SBI", "ICICI", "AXIS", "KOTAK"] as const;
export type WalletProvider = (typeof WALLET_PROVIDERS)[number];

export const WALLET_LABELS: Record<WalletProvider, string> = { GPAY: "Google Pay", PHONEPE: "PhonePe", PAYTM: "Paytm", BHIM: "BHIM" };

/** Card number used to demonstrate a declined payment. */
export const DECLINED_TEST_CARD = "4000000000000002";
export const SUCCESS_TEST_CARD = "4111111111111111";

export function luhnValid(digits: string): boolean {
  if (!/^\d{12,19}$/.test(digits)) return false;
  let sum = 0;
  let dbl = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = Number(digits[i]);
    if (dbl) { d *= 2; if (d > 9) d -= 9; }
    sum += d;
    dbl = !dbl;
  }
  return sum % 10 === 0;
}

/** Expiry "MM/YY": valid when the month is 1..12 and the card is not past its last month. */
export function expiryValid(mmyy: string, now: Date = new Date()): boolean {
  const m = /^(\d{2})\s*\/\s*(\d{2})$/.exec(mmyy.trim());
  if (!m) return false;
  const month = Number(m[1]);
  const year = 2000 + Number(m[2]);
  if (month < 1 || month > 12) return false;
  return year > now.getUTCFullYear() || (year === now.getUTCFullYear() && month >= now.getUTCMonth() + 1);
}

export const onlyDigits = (s: string) => s.replace(/\D/g, "");

export type PaymentOutcome = { ok: true; last4: string | null } | { ok: false; reason: string };

/** Decide the fake outcome for a card payment. */
export function cardOutcome(cardNumber: string): PaymentOutcome {
  const digits = onlyDigits(cardNumber);
  if (digits === DECLINED_TEST_CARD) return { ok: false, reason: "The bank declined this test card. Try another payment method or the test card 4111 1111 1111 1111." };
  return { ok: true, last4: digits.slice(-4) };
}
