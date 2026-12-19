// Limits against spam in chat and ticket comments (D-186). Pure rules; the server counts the rows in the database, so the limits
// hold on every server instance and survive a restart.

/** How far back an identical message counts as a repeat. */
export const REPEAT_WINDOW_MINUTES = 10;
/** Chat: the same message may be sent this many times in the window; the next one is refused (a retry or a "hi" twice is fine). */
export const CHAT_REPEAT_ALLOWED = 2;
/** Ticket comments: an identical comment inside the window is refused. */
export const COMMENT_REPEAT_ALLOWED = 1;
/** Ticket comments a customer may add in 24 hours (across all their tickets). */
export const COMMENT_DAILY_LIMIT = 40;

/** Same words, ignoring case, spacing and punctuation. */
export function normaliseForRepeat(text: string): string {
  return text.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, "").replace(/\s+/g, " ").trim();
}

/** How many of the earlier messages say the same thing as `text`. */
export function repeatCount(earlier: readonly string[], text: string): number {
  const key = normaliseForRepeat(text);
  if (!key) return 0;
  return earlier.filter((e) => normaliseForRepeat(e) === key).length;
}

/** True when sending `text` again would go over the allowed number of repeats. */
export function isTooRepetitive(earlier: readonly string[], text: string, allowed: number): boolean {
  return repeatCount(earlier, text) >= allowed;
}
