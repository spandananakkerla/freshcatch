// "Show a few first, more when asked" for lists of orders and tickets (D-164). The page asks for `?limit=N`; the list shows the
// newest N and a link to show more.

export const PAGE_STEP = 10;
export const PAGE_MAX = 500;

/** The number of rows to show, from the `limit` the page was asked for: at least one step, at most PAGE_MAX, in whole steps. */
export function pageLimit(raw: string | undefined, step: number = PAGE_STEP): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n < step) return step;
  return Math.min(PAGE_MAX, Math.ceil(n / step) * step);
}
