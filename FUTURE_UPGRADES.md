# FreshCatch – Future Upgrades TODO

Split approved in D-039. Full triage and reasoning: `design/scope-review.md`.

## Phase 2 (next iteration, extends the current data model)
- [ ] Eggs and Ready-to-Cook categories, sold by piece/pack (`sold_by` field) (D-035)
- [ ] Marinade add-ons with flat prices (D-036)
- [ ] Express 60-90 min delivery alongside scheduled slots (D-032)
- [ ] Daily chiller/freezer temperature logs (D-032)
- [ ] FSSAI / Halal document storage (D-032)
- [ ] Batch traceability: supplier and lot code from farm to order (D-032)
- [ ] Analytics: wastage %, peak hours, top cuts, margin (D-032)

> Update (D-057): reviews, ratings, the AI review summary and the fish cleaning add-on are on the contest's ideas list, so they are now IN SCOPE (see PLAN.md section 5b), not future work. "AI recipe for this cut" is also in scope.

## Raised by the owner's Catch Board design (D-054), undecided
- [ ] "Landed at" time and origin on stock batches (needs `landedAt`, `origin`; extends the Phase 2 traceability item)
- [ ] "Notify me" back-in-stock on sold-out items (in-app flag only until a notification channel exists)
- [ ] Priced add-on such as "Clean and scale +Rs 30" (belongs with the add-ons item)
- [ ] "Build my basket" AI helper: free text to a reviewable basket from in-stock items (conflicts with Jinn's three tools, needs a decision)
- [ ] Customer reviews, rating and AI-generated summary (already listed under Future)

## Future (needs new systems)
- [ ] Roles and permissions (RBAC): Super Admin, Store Manager, Butcher/Packer, Support Agent, Rider (D-032)
- [ ] Product reviews and ratings, verified-purchase only, with moderation
- [ ] AI summary of reviews per product
- [ ] Subscriptions and recurring orders
- [ ] Wallet, instant refunds, two-way weight-variance adjustment (D-033)
- [ ] Combo/box builders that deduct component stock
- [ ] Flash clearance triggers for near-expiry stock
- [ ] Rider app, insulated-bag tracking, real GPS, push updates (SSE/WebSockets) (D-013)
- [ ] Out-of-stock-at-packing policy with automatic line credit and notification (D-037, D-038)
- [ ] Guest support tickets with spam protection: per-IP rate limits, CAPTCHA, "unverified" flag (D-026)
- [ ] Agent-approved small credits via a separate, capped tool (D-016)
- [ ] Pre-orders for next-day slots with next-day stock planning (D-025)
- [ ] Password-reset email and SMS/phone OTP login (D-005)
- [ ] Real payment gateway in place of the fake flow (D-015, D-023)
- [ ] Standalone UPI option, if wanted (D-023)
- [ ] Final agent name to replace the temporary "Jinn" (D-026)

## Infrastructure and operations (added 2026-12-14, D-083 to D-086)
- [ ] Give Preview deployments their own database (today Preview and Production share the live one), or protect them so they cannot write
- [ ] Neon branches (instant copies of production) if the account moves off the Vercel-managed console; replaces the second `freshcatch-dev` database
- [ ] Read-only production login for Claude to run checks, if the owner wants checks without running scripts
- [ ] Change `sslmode=require` to `sslmode=verify-full` in all database URLs (silences the pg driver warning; no behaviour change today)
- [ ] CI on GitHub Actions: `npm run check` on every push and pull request
- [ ] Error and uptime monitoring for the live site, and a rotation plan for `NEXTAUTH_SECRET`
- [ ] Prisma 8 once it leaves release candidate (then remove the `effect` override if the upstream pin is fixed)
- [ ] Update `design/PRD.md` and `design/ux-design.md` to the chosen design (they still describe the interim UI)
- [ ] Demo-data script: reviews and review summaries join it when the reviews feature exists

## Added 2026-12-16
- **Move to Singapore (D-089).** New Neon databases (production and dev) in ap-southeast-1 and Vercel functions in sin1, so each query costs about 30 ms for users in India instead of about 240 ms. Needs new connection strings and a re-run of migrations and seed. Check first that the Vercel plan allows choosing the function region. Delete the US databases only after the new ones are verified.
- **45 cities (D-087).** Add Gurugram ... Guwahati as entries in `prisma/seed-data.ts` (`stores`, each with fish sourcing). A local city list with instant suggestions as the user types.
- **Cart kept per store.** Today the cart is shared across stores and rechecked against the new store's stock (D-088).
- **Privacy page:** add the line that "Use my location" sends coordinates once to OpenStreetMap; it was removed from the location dialog.
- **Stronger password checks (D-091).** A much bigger common-password list or a leaked-password check (for example the Have I Been Pwned range API, which sends only a hash prefix), optional two-step login, a "show password" toggle on signup, and password reset by email.
- **City-based prices (D-092).** Prices differ by city in real life; today one price list serves all stores.
- **Real-store delivery areas (D-095).** One store per metro with a 40-60 km radius is a demo simplification. A real business runs many small dark stores per city (about 3-8 km each), routes an order to the nearest store that has the stock, shows a delivery time based on distance, charges tiered delivery fees, and defines service areas by pincode or drawn zones with a real road-distance or map-routing service. It also needs rider capacity per store and a fallback when the nearest store is full.

## Added 2026-12-16 (later)
- **Image storage in Vercel Blob (D-099).** Pictures are rows in the database behind `src/backend/services/images.ts`. Move to a file store when there are hundreds of images or customer review photos; only that file changes.
- **Review photos** (customers attach a picture to a review); needs the Blob storage above.
- **Server-side product filtering** again if the catalogue grows to thousands of products; today the whole list (23) is filtered in the browser (D-099).
- **Unused image cleanup:** uploaded pictures that were never saved with a product stay in the table; add a periodic cleanup.
- **A second review summary in other languages** and a "most helpful" sort for reviews.
- **Customer account deletion** (self-serve); today it is by support ticket (see the Privacy page).

## Added 2026-12-17
- **Jinn, warmer FAQ answers.** A short polite opener before an FAQ answer (for example "I'm sorry, you can't change the slot after ordering yet, but here is what you can do:") added in Jinn only, without editing the FAQ text.
- **Jinn, tidier live-slot answer.** "Today: all slots closed. Tomorrow: 8 to 10 AM (8 places left), 10 AM to 12 PM (10)..." instead of one long sentence.
- **Jinn for guests** (setting `chat_guest_access`, now in the admin). Only after the daily AI spend cap exists; guests cannot get orders or tickets.
- **Daily AI spend cap and cost tracking with a kill switch** (criterion 04). The trace table already stores tokens and an estimated cost (`src/shared/rules/jinn-cost.ts`); a cap needs a daily total, a setting and a switch.
- **MCP server and automated flows** (criterion 02): expose Jinn's three tools over MCP; a low-stock or new-ticket flow that notifies a real app; the owner chooses the app.
- **Shared rate limits and caches** (Redis or similar). Chat and signup limits and the short caches are per server instance today.
- **Error and uptime monitoring**, and a retention rule for `ChatTrace` rows (they store customers' messages; the Privacy page says so).
- **Remove the unused Neon Auth service** ("Managed Better Auth" was switched on with the new Singapore database; this app does not use it) and delete the unused old US database once the owner confirms its name.
- **Preview deployments** still share the old US database (D-085); give them their own.
- **Eval set in CI** (`npm run evals` against a throwaway database) and AI-mode evals once a key exists; add the owner's own demo questions as they appear.
- **Jinn answer quality in the basic mode** is keyword-based with a coverage check (D-125); it fails safe (a ticket) but will ticket unusual rewordings. The AI mode is the real answer engine.

## Added 2026-12-18
- **Categories:** add, rename and delete categories from the admin (today only the photo, order and description are editable; the four names are fixed because filters, recipes and Jinn use them).
- **Landing time per store:** the usual landing time is one value per product for all stores; a per-store value would need a store-and-product table.
- **Photos:** replace the web-found product photos with properly licensed ones (Pexels, Pixabay, Unsplash) and credit them; record the source and licence of every photo at upload time.
- **MCP server and automated flows** over Jinn's tools and the stock and ticket events (assessment criterion 02).
- **Accessibility:** a rendered-page audit (colour contrast, keyboard order, zoom and reflow, touch targets) and a screen-reader pass; an automated axe check in the build.
- **Jinn:** raw reply and guard reason in traces, trace retention, card-number scrubbing in stored chats, spam handling, emergency wording, offering the cooking box from recipe answers.
- **Review summaries:** skip regeneration when reviews are unchanged, cap at the latest 50, keep the old summary when the AI fails.

## Added 2026-12-19 (what is built, and what is next)

Built today and waiting on `develop` (see `logs/2026-12-19/session-02_features-branches-and-staging.md`): roles and permissions, team safety, contact masking, review moderation, password reset with an Outbox, dashboard charts, packing board, payments and GST, traceability and wastage, purchase cost and margin, suppliers, receiving with a quality check, categories as records, purchase orders, supplier invoices, price history, reorder suggestions, pricing check and supplier scores.

**Next, no money needed**
- Notification centre inside the portal (low stock, failed payment, late order, overdue supplier invoice, new support ticket).
- Admin two-factor login with an authenticator app (backup codes), an active-sessions list and "sign out everywhere".
- Order exceptions queue (late, short weight, out of stock), substitutions and partial refunds, a slot calendar with holidays, stocktake, transfers between stores.
- Saved filters, global search and bulk actions in the admin; a mobile-friendly admin layout.
- Customer data export and deletion requests.
- Coupons and promotions; customer segments and lifetime value; loyalty balance.
- Price warning inside the product form; show short-weight credits to the customer; record the raw weight used when packing.
- Category-specific cuts and recipes; receiving rules (temperature limits) as settings.
- Seasonal forecast for reorder (festivals, weekdays, weather) instead of a 14-day average.
- System health page (errors, slow pages, AI spend), maintenance mode, feature switches.

**Needs money or an outside account**
- A real email service (order emails, password reset, admin invitations), SMS or WhatsApp, a payment gateway, map and route services, a rider app with live tracking, paid hosting and longer backups, monitoring, cold-chain sensors, licensed photos, the FSSAI licence and a lawyer for the privacy policy.

**Process**
- A Neon backup branch before every production migration; a staging site on its own database (`design/staging.md`); close the old pull requests; delete the old US databases in the order in `DECISION_AUDIT_LOG.md` O-27.
