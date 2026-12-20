# FreshCatch

Hyperlocal fresh fish, chicken, mutton and prawns: pick the cut and net weight, get it in a same-day slot. A demo / portfolio project with fictional data. Built with Next.js, PostgreSQL (Neon), Prisma and Auth.js.

Project documents:
- `PLAN.md` approved implementation plan
- `DECISION_AUDIT_LOG.md` every decision with its reason
- `design/` PRD, architecture, UX, SEO and accessibility, AI agent design, scope review
- `FUTURE_UPGRADES.md` Phase 2 and future work
- `logs/` Claude session logs, one folder per date
- `private/` the presenter's own notes (demo run sheet, Q&A notes, design explorations). Ignored by git; never pushed

## Status
- Phase 1 (foundation): scaffold, schema and migrations, seed data, health endpoint, `robots` and `sitemap`.
- Phase 2 (accounts and catalogue): sign up and log in, product list with search and filters, product page, location-first store selection ("Use my location" or city / pincode), design A (Forest Ledger) with a theme system (A and B).
- Phase 5 (admin portal), first slice: dashboard, orders with status control, daily stock in kg with planning for tomorrow, products add and edit, store-scoped access. See D-079.
- Phase 3 (cart and checkout): cart saved per user, fish cleaning add-on, slots with a per-slot limit, fake payment (card, wallet, netbanking, cash on delivery), atomic stock and slot reservation, order history and order detail, demo daily stock rollover, Today/Tomorrow delivery slots (tomorrow orders plan extra stock), order stages that advance by themselves in demo mode.
- Deployed (2026-12-14): GitHub repo (private while building, public for the evaluation), Vercel at https://freshcatch-fawn.vercel.app/, Neon (production and a separate dev database). Production smoke test passed; see `logs/2026-12-14/session-03_deploy-neon-and-production-smoke-test.md`.
- Added 2026-12-16: 8 metro stores with per-city fish sourcing and delivery radius (D-087, D-095), "nearest store" message instead of serving everywhere (D-088), customer cancel with a required reason (D-093), password rules (D-091), 23 products with drawn pictures and a boneless cut for country chicken (D-092, D-096), reviews and ratings with a "Customers say" summary that works without an AI key (D-097, D-098), admin picture upload for products and cuts in three sizes (D-099), product list filtering in the browser (D-099), FAQ, Privacy and Accessibility pages, a printable invoice for every placed order (D-102), a delivery phone number saved with the address (D-106), busy indicators (the swimming fish), form checks before any server call (D-090).
- Jinn, the support and FAQ assistant (chat button on every page; basic mode without a key, AI mode with one; every answer cites its sources; problems become support tickets; D-104).
- AI recipe for the chosen cut on every product page (two recipes of up to five steps; hand-written without a key, AI-written and saved with one; D-105).
- GST: prices include GST; food items 0% and fees 18% by default (editable); a tax invoice with the store GSTIN, HSN/SAC and CGST/SGST (D-110).
- Admin "Slots and settings" page: slot limit globally, per store and per slot, plus cleaning fee, delivery fee, minimum order, radius and slot cutoffs (D-108).
- A customer FAQ of 62 questions in 13 groups (D-114) and a technology-choices document, `design/technology-choices.md`.
- Added 2026-12-16 to 2026-12-17: Jinn answers slots, policies, in-stock products, category lists, recipes and orders with source cards and in English, Hindi and Hinglish; Jinn traces and a 48-case eval set (D-117, D-125); Jinn on/off, guest access and message limits in the admin (D-119); order stages that follow the delivery slot (D-112); reviews for delivered buyers with an edit card (D-109, D-111); a full-screen busy card when placing an order (D-126); live at https://freshcatch-fawn.vercel.app/ in Singapore (D-120, D-121).
- Added 2026-12-17: demo data script (`prisma/seed-demo.ts`), a 7-day sales table on the admin dashboard, the delivery day on the customer's orders list, a 6 to 8 PM slot with admin Add slot and Active switches, and a stock check that depends on the delivery day (an order for tomorrow is no longer blocked by today's leftover stock; D-140 to D-144).
- Added 2026-12-17 to 2026-12-18: customer and admin support ticket pages with conversations and a daily ticket limit; orders and tickets lists that show a few first with Show more; admin Customers list and detail, Categories screen (photo, order, description), and admin orders across all of an admin's stores; Jinn finds a typed order number, asks which order before answering "where is my order" or raising a complaint ticket, and replies in the language of the latest message; a "What are we cooking today?" box (dish to recipe to basket to cart, with occasion buttons); real photos on the category cards; an About page; an editable landing time per product (product form) with a landed-at time and a prefilled origin when adding stock; a live "Customers say" summary that appears after a review is saved (D-163 to D-179).
- Not built yet: reviews moderation, activity log, butcher station, FAQ editor, roles and permissions, theme picker, assigning admins, demo reset, Order again, adding or renaming a category, the MCP server and automated flows (assessment criterion 02).

## Project structure
Front end and back end live in separate folders of the one Next.js app (D-072). `npm run check:boundaries` fails if they cross.

```
src/
  app/        Route layer (Next.js needs it): thin pages that call a backend service and render a frontend view,
              and one-line API routes that re-export a backend handler. The only place the two sides meet.
  frontend/   Everything the browser shows. No database, no server-only code, no imports from backend.
    components/   ui, layout, product, cart, checkout, auth
    views/        one screen each (pure presentation, data comes in as props)
    themes/       CSS generation for themes     styles/   global stylesheet     fonts.ts
  backend/    Everything that runs on the server. No UI code.
    api/          HTTP handlers (session, rate limit, parse, call a service, respond)
    services/     business logic and database access (cart, catalogue, checkout, orders, slots, location, rollover ...)
    validation/   request schemas (zod)    auth/   login and session    db/   Prisma client    security/   rate limiting
    config.ts     environment settings
  shared/     Pure code both sides use: types, labels, formatting, price / weight / slot / payment rules, theme registry. No React, no database.
prisma/       schema, migrations, seed (backend data)
scripts/      check-boundaries.ts, check-themes.ts
```
Rules: frontend never imports backend or Prisma; backend never contains UI (.tsx, next/link, react-dom); shared imports neither and stays pure. Data shapes that travel between sides (for example `ProductView`, `CartView`, `OrderDetail`) live in `src/shared/types`.

## Requirements
- Node.js 20 or newer (built and tested on Node 22)
- A PostgreSQL database. Free option: a Neon project at neon.tech

## Setup
```bash
npm install
cp .env.example .env        # then edit .env
```
Fill in `.env` (this is your **development** file; use a dev database, not production):
- `DATABASE_URL`: the pooled Neon connection string of your dev database. It stays on your machine; never commit `.env`.
- `DIRECT_DATABASE_URL`: the direct (non-pooled) string of the same database. The Prisma CLI (migrate, seed) uses it when set.
- `NEXTAUTH_SECRET`: any long random string (`openssl rand -base64 32`).
- `TRACKING_MODE`: `demo` (default) or `live`.
- `ANTHROPIC_API_KEY`: optional. Without it the support agent runs in the rule-based fallback mode.
- `AI_RECIPE_MODEL`: optional model for the AI recipes (default `claude-haiku-5-5`); each cut is asked once and saved. Without a key the hand-written recipes are shown.
- `AI_JINN_MODEL`: optional model for Jinn (default `claude-haiku-5-5`); used only with `ANTHROPIC_API_KEY`, otherwise Jinn answers in its basic mode.
- `AI_SUMMARY_MODEL`: optional model for the "Customers say" review summary (default `claude-haiku-5-5`). With a key the AI writes the summary (labelled "AI-generated from customer reviews"); without one a rule-based summary is shown, labelled "Summary from customer reviews". `npm run summaries:refresh` rebuilds all summaries.

Create tables and seed data (needs a real `DATABASE_URL`):
```bash
npm run db:deploy     # applies prisma/migrations (use db:migrate during development)
npm run db:seed       # 5 stores, 13 products, FAQs, today's stock, test users
npm run dev           # http://localhost:3000
```
Start over with `npm run db:reset` followed by `npm run db:seed`. **Only ever on the dev database**: check the host in `.env` first; `db:reset` erases everything.

## Environments and deployment (D-083 to D-086)
- `.env` = dev database and local settings. It is the only env file Next.js and the Prisma CLI should read.
- Do **not** create `.env.local`: Next.js loads it before `.env`, so a stale value there sends the running app to the wrong database.
- `.env.prod` (git-ignored) = the production connection string only, for the planned demo-data script. Nothing else reads it.
- Production runs on Vercel. A push to `main` deploys; for Production builds `scripts/vercel-build.mjs` first runs `prisma migrate deploy` (Preview builds never migrate). Keep the Vercel Build Command override empty so `vercel-build` is used.
- Production and Preview currently share the live database. Never test destructive things on a Preview deployment.
- If your router DNS refuses `*.neon.tech` (P1001 on every Prisma command), add a per-domain DNS rule; see `C:\dev-notes\system-changes\` on the owner's machine.

## Test list (run 2026-12-17 on the live site)
Run against https://freshcatch-fawn.vercel.app/ with the seeded test accounts, by calling the same pages and APIs the buttons call, plus the 85 unit tests locally. The ten main checks come first, including wrong use; the longer table after them lists every other case that was tried.

| # | What was checked | Result |
|---|---|---|
| 1 | A logged-out visitor opening Cart, Checkout, Orders or an order page is sent to the login page | Pass |
| 2 | A logged-out visitor typing `/admin` or `/admin/products` is sent to the login page | Pass |
| 3 | A logged-in customer typing `/admin`, `/admin/products` or `/admin/stock` is sent back to the home page | Pass |
| 4 | An admin action (add product, add stock, change order status) is refused: 401 when logged out, 403 for a customer | Pass |
| 5 | A customer opening or cancelling someone else's order, or its invoice, by number gets "not found" | Pass |
| 6 | A wrong password is refused; a 3-character password at signup is refused | Pass |
| 7 | Checkout with an empty cart is blocked and no order is created | Pass |
| 8 | A card the bank declines (4000 0000 0000 0002) shows a plain message, the cart stays, and no order, stock or slot is taken | Pass |
| 9 | A shopper buys boneless and curry cut: the order saves the slot, cut, weight, price and phone; the cart empties; stock is reserved and then used on delivery | Pass |
| 10 | 85 unit tests (weights, cart prices, slot cutoff and full slot, boneless must cost more, cancel rules, passwords, reviews, delivery area, Jinn red-team cases) | Pass (85 of 85) |

### Other cases tried (all live, 2026-12-17)
| Area | Case | Result |
|---|---|---|
| Cart | Weight of 300 g, quantity 0, quantity 999, a cut that does not exist, a body that is not JSON | Refused with a plain message (400 or 404): Pass |
| Cart | Adding when logged out | 401: Pass |
| Cart | Same item added twice merges the quantity; changing the quantity and the cleaning add-on updates the price (Rs 30 per pack); another user's cart item cannot be changed | Pass |
| Price | Country chicken 500 g: curry cut Rs 225, boneless Rs 310 per pack, so boneless costs more; total shows GST and delivery | Pass |
| Checkout | Pincode of 2 digits, phone of 3 digits, another user's address, a card number that fails the check, an expired card | Each refused with a plain message: Pass |
| Checkout | A slot that has closed (8 to 10 AM today) | Refused (409): Pass |
| Checkout | Order below the store's minimum (Rs 199) | Refused: Pass |
| Checkout | 10 packs of 1 kg when the store has 3 kg | Refused, stock unchanged: Pass |
| Slot limit | Slot limit set to 1, first order accepted, second refused; limit set back afterwards | Pass |
| Orders | Order page shows the status timeline, items, GST, payment, slot and address; the tax invoice opens | Pass |
| Orders | Cancel with no reason, "Other" with no detail, someone else's order, an order already cancelled, an order already delivered | Each refused with a plain message: Pass |
| Orders | Cancel a placed order for today: the reserved stock comes back | Pass |
| Admin | Move an order Confirmed, Packing, Packed, Out for delivery, Delivered; stock reserved is then used | Pass |
| Admin | Add a product (name missing: refused; boneless cheaper than whole: refused); the valid one shows in the store at once, as sold out until stock is added | Pass |
| Admin | Add stock (50 g and 600 kg refused; 3 kg accepted, product goes in stock); edit a price; hide a product (it leaves the store list and its page) | Pass |
| Reviews | Before delivery, for a product never bought, or logged out: refused. After delivery: rating 0 and 6 refused, a valid review saved, a second review updates the first, the average and count change | Pass |
| Jinn | A slots question is answered from the FAQ with the live slots listed | Pass |

Not covered yet: "Use my location" (needs a browser permission prompt), the invoice print preview, the admin image upload form, every AI feature with a real key (they run in their labelled fallback mode until a key is added), screen reader and keyboard testing.

Data left on the live database by these checks: demo customer orders 2 to 5 (one delivered, three cancelled), one review on Country Chicken, one hidden test product (Test Kingfish) with 3 kg of stock.

### Live re-test, 2026-12-18 (production, after the last deploy)
66 checks against https://freshcatch-fawn.vercel.app/ with the seeded demo customer, calling the same pages and APIs the buttons call. These checks only read data or send requests that must be refused, so no orders, tickets or stock were created on the live site (placing, declining and cancelling orders were last run live on 2026-12-17 and on the dev copy since). 66 of 66 pass.

| Area | What was checked | Result |
|---|---|---|
| Access | Logged-out visitors are sent to login from Cart, Checkout, Orders, an order, Support, Account and all eight admin pages; a customer typing an admin address is sent home; a wrong password does not log in | Pass |
| Admin actions | Add stock, add product, categories, settings, order status and picture upload: 401 logged out, 403 for a customer | Pass |
| Ownership | Another customer's order and its invoice are "not found"; cancelling a missing order is refused; cancelling logged out is 401 | Pass |
| Signup, cart, checkout | A 3-character password, a 300 g weight, quantity 999 and a cut that does not exist are refused; checkout and cart logged out are 401 | Pass |
| Pages | Home, About, Privacy (cookie text), FAQ, Accessibility, Login, Signup load; robots and sitemap (with About and products); home order is trust strip, cooking box, categories | Pass |
| Cooking box | Too-short dish and no location are refused; "chicken biryani" gives a recipe and a basket; "paneer biryani" is not planned | Pass |
| Category photos and board | Four category cards with real photos; landed times differ per product (05:30 to 07:00 IST) | Pass |
| Reviews | Tiger Prawns and Pomfret show a summary box; Broiler Chicken has none (kept for the live demo); rating 0 and logged-out reviews are refused | Pass |
| Jinn (AI mode) | A Hinglish price question gets prices with a source; "where is my order" asks which number; a named own order is answered; an order that is not theirs is declined without details; a general illness remark gets no ticket; a complaint asks which order first; an injection attempt and an unsold item (eggs) are declined; a 900-character message is cut to 500 | Pass |

Known small edge: an order number of 8 or more digits is not read as an order number, so Jinn asks which order the customer means (harmless; nothing is revealed).

## Test cards (for the demo presenter, not shown on the site)
Card payments are simulated. In the card form use any name, any future expiry (for example 12/30) and any 3 digit CVV:
- `4111 1111 1111 1111` succeeds.
- `4000 0000 0000 0002` is declined ("Your bank declined this payment...").
Wallets, netbanking and cash on delivery always succeed. The card number is checked and never stored; only the last four digits are kept.

## Test accounts (fictional, seeded)
| Role | Email | Password |
|---|---|---|
| Customer | customer@freshcatch.test | FreshCatch-Customer-1 |
| Admin | admin@freshcatch.test | shared privately with the reviewer; it is not in this repository |

The admin password is never written in code. `npm run db:seed` uses `SEED_ADMIN_PASSWORD` if it is set, otherwise it makes a random one that is not shown. To set a known admin password on any database (it asks twice, typing is hidden, nothing is stored in a file or the shell history): `npx tsx prisma/set-admin-password.ts <start of the host name> [--database <name>]`. Override the customer password with `SEED_CUSTOMER_PASSWORD`.

## Scripts
| Script | Purpose |
|---|---|
| `npm run dev` / `build` / `start` | Next.js |
| `npm run typecheck` | TypeScript check |
| `npm test` | Unit tests (weights, prices, cart totals, slots, payment, delivery area, city matching, passwords, checkout and signup checks, cancel rules, reviews and summary, product filters, Jinn intent and red-team checks) |
| `npm run check:boundaries` | Fails if frontend, backend and shared break the folder rules |
| `npm run themes:check` | Contrast check (7:1) for every theme |
| `npm run check:css` | Fails on unbalanced braces in the stylesheet (a stray brace breaks the whole site) |
| `npm run check` | Typecheck, CSS check, boundaries, unit tests and theme check together |
| `npm run db:generate` | Regenerate the Prisma client into `src/generated` |
| `npm run db:migrate` / `db:deploy` | Create/apply migrations |
| `npm run db:seed` | Seed fictional data |
| `npm run faq:sync` | Adds and updates only the FAQs from the seed data (matched by question); nothing else is reset. Safe to repeat, also on production |
| `npm run photos:import` | Attaches the photos in `photos-inbox/` to products and cuts by file name (`hilsa.jpg`, `hilsa-currycut.jpg`; see the header of `prisma/import-photos.ts`). Safe to repeat |
| `npx tsx prisma/refresh-summaries.ts <host start> [--database neondb] [--skip slug,slug] [--apply]` (or `npm run summaries:refresh` for the dev database) | Rebuilds the "Customers say" summary of every product with 3 or more reviews (AI when `ANTHROPIC_API_KEY` is set, otherwise rule-based). Prints the host and database, stops if the host is not the one you typed, and is a dry run until you add `--apply`. `--skip` leaves products alone (for example one kept empty for a live demo). Safe to repeat |
| `npm run evals` | Runs Jinn's 50-case eval set through the real chat pipeline (AI when a key is set, otherwise the basic mode) and writes a report to `logs/evals/`. Creates `eval.jinn@freshcatch.test`; run only on dev or after a host check |
| `node scripts/setup-database.mjs <host start>` | Loads a fresh database: migrations, seed, FAQs and photos. Stops unless the host in `DATABASE_URL` and `DIRECT_DATABASE_URL` starts with what you typed |
| `npx tsx prisma/<script>.ts --flag` | In PowerShell, `npm run x -- --flag` loses the `--`; run seeds and syncs this way when a flag is needed (`seed.ts --force`, `sync-faqs.ts --prune`) |
| `npx tsx prisma/seed-demo.ts <host start> [--database neondb] [--demo-day YYYY-MM-DD] [--apply \| --remove]` | Demo data: 58 fictional orders over the 6 days before the demo day, the demo day itself and the day after (delivered, in progress, cancelled, cancellable, one full slot), one review, two tickets. Prints only what it would do unless `--apply`; every row it makes is tagged and a second run replaces its own rows; today's stock is not touched |
| `npx tsx prisma/seed-demo-stores.ts <host start> [--database neondb] [--demo-day YYYY-MM-DD] [--apply]` | Adds demo orders to every store except the first (D-182). Only adds; dry run unless `--apply`. |
| `npx tsx prisma/backfill-demo-stock.ts <host start> [--database neondb] [--skip-first-store] [--apply]` | Makes today's stock agree with today's demo orders (D-181). Run once after the seed. |
| `npx tsx prisma/set-admin-role.ts <host start> <email> owner\|manager\|operator\|catalogue\|support\|viewer [--stores 2,3] [--database neondb] [--apply]` | Gives an existing account an admin role and stores (D-190). The Team and roles page does the same in the portal. |
| `npx tsx prisma/purge-chat.ts <host start> [--database neondb] [--days 90] [--scrub-existing] [--apply]` | Deletes chat records older than the retention period and removes card-like numbers from old text (D-185). |
| `npx tsx prisma/estimate-costs.ts <host start> [--database neondb] [--apply]` | Fills a labelled demo cost estimate on stock lots with no cost (D-200). |
| `npx tsx prisma/fix-landed-times.ts <host start> [--database neondb] [--apply]` | One-off repair (D-176): sets today's demo stock batches to each product's own usual landing time once that time has passed. Dry run by default; host and database guard |
| `npx tsx prisma/set-admin-password.ts <host start> [--database neondb]` | Sets the admin password with a hidden prompt (see Test accounts) |
| `npm run vercel-build` | What Vercel runs: migrate (Production only), then build. Do not run locally against production |

## Modes
- `TRACKING_MODE=demo`: any city is served, orders advance automatically, simulated rider map, footer disclosure line. Every order still writes real data.
- `TRACKING_MODE=live`: staff move orders by hand, delivery radius is enforced, no simulation.
- `SITE_INDEXABLE=true` only on the public demo; otherwise `robots.txt` disallows everything and pages carry `noindex`.

## Notes and assumptions
- All data is fictional. Prices, yields and stock quantities are illustrative assumptions, not market data.
- Payments are simulated (test mode). Never enter real card details.
- Product photos are not yet added; the UI uses a neutral placeholder. Photos and `CREDITS.md` come with the catalogue work.
- Auth uses next-auth v4 (stable) with the Credentials provider.

## Product pictures (D-096, D-099, D-100)
- Every product has a drawn picture (`src/frontend/components/ui/ProductArt.tsx`) until it gets a photo.
- Photos: an admin uploads one in the product's edit form (the server makes thumbnail, medium and large sizes and stores them in the database), and each cut can have its own photo. Or drop `<slug>.jpg` into `public/products/` and run the seed.
- To find photos use `design/photo-search-list.md`; record each photo's source and licence in `CREDITS.md`.
