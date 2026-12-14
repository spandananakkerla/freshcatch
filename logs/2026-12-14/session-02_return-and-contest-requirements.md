# Session 02: Return, home structure, contest requirements

- Date: 2026-12-14 (the owner returned the same day; filed under the same date folder)
- Requested by: project owner
- Goal: discuss the home page structure, location prompt and the user flow; then reconcile everything with the contest brief.

## What was discussed
- Home structure proposed by the owner: header, hero, live board (item, landing time, left today, per-kg price, no Add button), shop by category, "what are we cooking today", footer. My view: good; refinements (thin hero, show the next slot, a trust row, make category earn its place, a no-AI fallback for the cooking section, honest "updated at" for "live"). Recommended no Add button on board rows (cut and weight are needed first); rows link to the product page. Location should be prompted on first load (already D-028), with permission asked only on tap, and a "just browsing" exit.
- Flow from landing to order, and where the product list page fits: a side path (browse and filter), reached from "See all", categories, occasion chips, search and "Products"; "Continue shopping" returns to it with filters kept.
- Contest brief supplied twice: 8 core features plus 4 rules (D-057), then the "ideas" list.

## Decisions
D-056 cut names, D-057 contest requirements incorporated, D-058 order of work (contest minimum first), D-059 board row opens the product page (Q21 A), D-060 admin portal and inventory modes (live: manual, assigned admin only; demo: auto-restock plus manual edits), D-061 shared catalogue editable by every admin, stock/slots/orders scoped to assigned stores (Q22 A). D-062 only buyers with a delivered order may review (Q23 A), D-063 AI recipe and review summary use labelled fallbacks without a key and cache results (Q24 A), D-064 slot capacity default 10, configurable per store and globally with store priority, and daily stock and minimum inventory derived from it (Q25, owner's own option; contest "at most 10" risk noted). D-065 fish cleaning is per fish line at Rs 30 (Q26 A). Also answered in chat: where search and filter live (global header search, chips on home as links, full panel on the product list page, filters in the URL). Open: Q23 (who may review) plus three upcoming questions (see the decision log).

## Design chosen (D-067) and theming (D-068)
Owner chose design A for now, wants B added as a theme this week, themes configurable globally and per store (store wins), and eventually every theme seen to be selectable from the admin panel with the same structure and flow. Q27 answered (D-069): themeable SVG icons by default, photos layered on the product page and cards where available.

## Next step
All design and feature questions are answered. Proposed order of work: (1) close Phase 2 by applying design A on tokens (theme registry, CSS variables), replacing the PNG art with SVG icons, adding the thin hero, board without Add buttons, location prompt, trust row and cooking section, and the product page structure; (2) theme B as a second token set; (3) Phase 3 (basket, slots, checkout, fake payment, cleaning, Use my location in the address form); then Phases 4 and 5 and the contest checkpoint. Waiting for the owner's go-ahead.

## Blend designs updated (D-066)
The owner asked whether the five blended designs matched the discussed structure and flow; they did not (written before the discussion). All five were updated to 19 pages each (new: location prompt, admin products, admin product edit, admin settings and capacity; changed: home, product list, product page, basket, checkout, payment, orders, order detail, admin stock). Previews re-rendered (120 screenshots); gallery at `design/blend/index.html`. Checked visually: see D-066 for what was and was not viewed.

## Changes made
- `prisma/seed-data.ts`: chicken "Whole, skin-on" cuts are now `WHOLE` (named "Whole"); `src/lib/labels.ts`: prawn "Shell-on" label removed (so it reads "Whole"); `src/app/products/page.tsx`: cut filter no longer lists skin-on.
- `PLAN.md`: new section 5b (contest traceability and order of work). `DECISION_AUDIT_LOG.md`: D-056 to D-058 and updated open questions.

## Checks
- Typecheck passes; 5 unit tests pass. Not run: reseed against a database (none running), visual check of the cut labels.

## Gaps noticed
- The blend designs have no admin add/edit product screens (needed for contest item 8): to add.
- The contest says each slot takes at most 10 orders; our default is 10 but admin-editable (question pending).
- The database must be reseeded for the cut renames to appear.

## Next
Owner answers Q21 (board row tap) and the design choice (Q20); then the phase work in D-058 begins (Phase 3).


## Build: design A applied (after D-069)
Done: schema (store theme override, batch landedAt and origin) with migration 20261214120000; theme registry `src/themes` (A and B) with a 7:1 contrast gate (`npm run themes:check`, both pass); theme resolved store > global > default (`src/lib/theme.ts`); stylesheet rebuilt from design A; SVG icons replace the PNG art; header with location pill and dialog (first visit opens it; Use my location, city, store list, Just browsing); home with hero, slots panel, Catch Board, trust row, cooking chips, categories; product list and product page restyled; login, signup and admin shell restyled; slot status rules with unit tests (7 tests pass). Checked by screenshots of both themes (desktop and mobile) against a stand-in Postgres.
Not done / known gaps: no ESLint config in the project; footer links to /faq, /privacy and /accessibility still 404 (FAQ arrives with Jinn, the other two are small pages to add); cart is not built so Add to cart is still off; the admin Appearance page (choose theme) is not built, theme B is previewed with the dev-only THEME_OVERRIDE variable or by setting the `theme` app setting; Ask Jinn button and the cooking prompt box wait for the Jinn phase; photos pending.

## Owner testing feedback (D-070)
Four observations fixed: no data before a location is set; location remembered one year in a cookie; dialog has only Use my location and city or pincode (server lookup added to /api/location); mobile header re-ordered. Checked with a browser script: first visit opens the dialog, Esc does not close it, /products shows no rows without a location, typing Pune selects the Pune store and the board loads, reload keeps the choice, mobile header has no horizontal overflow (logged in and out). API checked for Pune, pincode 500081, nonsense text (404), too-short text (400) and coordinates.

## Phase 3 built (D-071)
Done: tab icon; cart saved per user (add, change packs, fish cleaning toggle, remove, stock warnings, totals); checkout with address (saved or new, Use my location), slot choice and fake payment (card, wallet, netbanking, cash on delivery); atomic reservation of slot place and stock; order history and order detail with ownership check; header cart badge and Orders link. Tests: 12 unit tests pass (weights, slots, totals, stock need, card rules). Browser test passed: login redirects, cart API 401 when logged out, cleaning fee, below-minimum block, declined then successful card, order placed, cart emptied, history, another user gets 404, two parallel checkouts give one order, slot filled at exactly 10 and refused after, slot shows Full. Database check passed on 10 test orders: totals add up, one payment each, card stored as last 4 digits, reserved stock equals movements, slots match orders. The test database was then reset to a clean seed.
Not done: demo stage tracker and auto-advance (so orders stay at Placed), Order again and printable invoice, address book management page, phone number capture, live-mode radius check uses coordinates only when the address has them, admin screens, Jinn and FAQ, reviews, AI recipe, footer pages (/faq, /privacy, /accessibility).

## Owner testing: Add to cart 500, and front end / back end split (D-072, D-073)
Bug: Add to cart gave 500 because the browser held a login for a user deleted when the test database was reset (foreign key error). Fixed by checking the user exists on every request; reproduced with a deleted user and confirmed 401 / redirect / login prompt.
Owner asked for front end and back end in separate folders; asked which kind of split (one question with three options); owner chose A, folders in one Next.js app. Done: 38 files moved and 148 imports rewritten by script, shared data types extracted, API handlers moved to `src/backend/api` with logic in services and schemas in validation, pages reduced to glue with screens in `src/frontend/views`, header and footer made presentational, `check:boundaries` added and proven to fail on planted violations. All checks pass: typecheck, 72 files respect the boundaries, 12 unit tests, themes, and the full browser test (including parallel double submit and slot filled at exactly 10).
Also built the demo daily stock rollover that was missing (D-073) and tested it by simulating tomorrow. Test database reset to a clean seed afterwards.
Still not built: order stage tracker, Order again and invoice, admin screens, Jinn and FAQ, reviews, AI recipe, footer pages (/faq, /privacy, /accessibility).

## Owner testing round 3 (observations 1 to 4)
- Hydration warning: caused by the Grammarly extension (`data-gr-ext-installed` on body), shown in the dev log; clean browser shows no warning on 7 pages. Suppressed on html/body (D-077).
- Login from home now lands on home; `?next` kept (D-077).
- Slots: Today and Tomorrow (D-074). It was 7:36 PM while testing, so all of today's slots were really closed: forced closed slot refused (409), tomorrow order placed, shown as Scheduled.
- Scheduled orders and stock planning (D-075): moved the test database one day back; daily stock gained the 2,668 g the scheduled order needed, order took its stock, then delivery consumed it (reserved back to 0, RESERVE = CONSUME).
- Order stages in demo (D-076): same-day order aged 7 minutes showed Packed with the reservation still held; aged 20 minutes showed Delivered and stock consumed.
- Verified: typecheck, boundaries (77 files), 16 unit tests, themes. Not verified: real Neon database, behaviour in live mode (admin-driven stages are Phase 5).

## Round 4: account menu, admin portal (first slice), design documents
- Account dropdown in the header (D-078).
- Admin portal slice 1 (D-079). Verified in the browser on a local database: guards (logged out 401 and login redirect, customer 403 and redirect), product create with the boneless rule, duplicate refused, price change live in the shop, hide gives 404, stock add and write-off and recount with refusals, scheduled order confirm blocked from packing, cancel with reason, same-day order moved through all five steps by hand, paid cancel shows refunded, second admin limited to one store (404 on another store's order, 403 on switching), catalogue shared. Database checks after: reserved = RESERVE - RELEASE - CONSUME, slot counts equal live orders, payments refunded or collected, 16 audit rows. Not verified: real Neon database, live mode end to end, screen reader.
- Wireframes and data-model documents generated (D-080).
