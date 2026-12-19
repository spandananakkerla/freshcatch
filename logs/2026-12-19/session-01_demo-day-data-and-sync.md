# Session 01 (2026-12-19): demo day, stock and orders in sync for every store

- Date: 2026-12-19 (about 11:30 to the demo at 2 PM IST)
- Requested by: the owner (spandananakkerla)
- Goal: before the Evaluation 1 demo, test the main flows on dev and production, make today's demo orders, stock, slots, board, admin panels and revenue agree in every store, and prepare the question session.

## What was done
- Found that the demo-data script writes today's orders without touching stock, so the Catch Board looked full beside delivered orders (D-181).
- New `prisma/backfill-demo-stock.ts`: delivered demo orders lower stock on hand, in-progress ones reserve stock; dry run by default, host guard, safe to repeat (D-181). Option `--skip-first-store` leaves Hyderabad untouched.
- New `prisma/seed-demo-stores.ts`: adds 7 demo orders to each store except Hyderabad (49 in all), only adds, skips a store that already has 3 or more (D-182).
- Dev flows tested through the same APIs the buttons call and then by the owner in the browser: sign-up, order and stock reserve, order in the admin portal and the database, dashboard revenue, review and live AI summary, admin add stock, AI recipe, Jinn.
- Production (`neondb`, host `ep-fragrant-cloud`), on the owner's explicit instruction: demo data for 19 Dec, both backfills, and the 49 orders. Read-only checks per store: orders equal slot bookings, reserved kg equal in-progress kg, no stock rows with reserved above on hand.
- Owner's questions answered: when stock drops (reserved at order, used at delivery), why admin shows raw kg and the board net kg, how "Use my location" works, response times on the live site (0.25 to 0.4 s warm, 1 to 3 s on the first request after idle).
- Private notes: `private/tech-cheatsheet.md` (not in git).

## Decisions
D-181, D-182.

## Tests / checks run and results
- `npm run check` passes (typecheck, CSS, boundaries, unit tests, themes).
- Per-store sync check on dev and on production, as above. Not tested: the production admin portal on screen, and the board for every store in a browser.

## Problems and resolutions
- An earlier message of mine said "58 orders for 19 Dec"; the 58 were spread over 8 days, and the demo day had 10. Corrected.
- Stock for a store is created on its first products-page visit, so each store was visited once before its backfill.
- One test order (#181, throwaway account `qa.prod...@freshcatch.test`) was placed on production; it is still in Hyderabad's numbers until cancelled.

## Open questions and next step
- The owner showed all flows at the demo but could not explain the flows with tables; flow tables are a next item.
- Repository stays public for about a week, then private again (D-138).
- Cancel production order #181; remove the dev `qa.*` rows.
