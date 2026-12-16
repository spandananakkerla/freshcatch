// Review rules (D-062, D-097): who a review is shown as, what is accepted, and how ratings are summed up.

export const REVIEW_TEXT_MAX = 500;
export const REVIEW_TEXT_MIN = 10; // when a text is written at all; the star rating alone is also fine

export type ReviewField = "rating" | "text";

/** Problems with a review, one message per field, in plain words. Empty when it is acceptable. */
export function checkReview(input: { rating: number; text: string }): Partial<Record<ReviewField, string>> {
  const out: Partial<Record<ReviewField, string>> = {};
  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) out.rating = "Please choose a rating from 1 to 5 stars.";
  const t = input.text.trim();
  if (t.length > 0 && t.length < REVIEW_TEXT_MIN) out.text = `Please write at least ${REVIEW_TEXT_MIN} characters, or leave it empty.`;
  if (t.length > REVIEW_TEXT_MAX) out.text = `Please keep your review to ${REVIEW_TEXT_MAX} characters.`;
  return out;
}

/** Review text as stored: control characters removed, spaces tidied. Never HTML; the page escapes it when shown. */
export const cleanReviewText = (text: string): string =>
  // eslint-disable-next-line no-control-regex
  text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").replace(/[ \t]+/g, " ").trim();

/** "Rajini Naidu" becomes "Rajini N."; a single name stays as it is. Full names are never shown. */
export function displayName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "A customer";
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}

export interface RatingSummary {
  count: number;
  average: number; // one decimal, 0 when there are no reviews
  distribution: [number, number, number, number, number]; // index 0 = 1 star ... index 4 = 5 stars
}

export function summariseRatings(ratings: number[]): RatingSummary {
  const distribution: RatingSummary["distribution"] = [0, 0, 0, 0, 0];
  for (const r of ratings) if (r >= 1 && r <= 5) distribution[r - 1]++;
  const count = distribution.reduce((a, b) => a + b, 0);
  const sum = distribution.reduce((a, n, i) => a + n * (i + 1), 0);
  return { count, average: count ? Math.round((sum / count) * 10) / 10 : 0, distribution };
}
