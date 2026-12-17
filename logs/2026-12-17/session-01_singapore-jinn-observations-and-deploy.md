# Session 01 (2026-12-17): Singapore move, Jinn traces and evals, observations round 3, deploy

- Date: 2026-12-16 evening to 2026-12-17. This is the second half of the session that began on 2026-12-15 and is logged in `../2026-12-16/session-01_cities-reviews-images-faq-and-fixes.md`; filed under its end date (see `../README.md`).
- Requested by: the owner (spandananakkerla), working one observation at a time.
- Goal: finish the 15-point round 2 list (Jinn answers, FAQ, timing), put the work live, prove Jinn works (eval set and traces), fix speed, then take the owner's ten round 3 observations one by one, and deploy again.

## What was done (in order)
1. **Round 2, last items (D-112 to D-115).** Order stage timing now follows the delivery slot (Confirmed after 1 minute, Packing at most an hour before the slot, Packed and Out for delivery a minute apart, Delivered when the slot starts). FAQ rebuilt from the whole project (62 questions, 13 groups, with cancellation and refunds). Privacy and Accessibility pages from one shared text. Jinn reads and cites the FAQ, the two policy pages, in-stock products, delivery slots and recipes; warm tone; English, Hindi and Hinglish in the basic mode (option C); opening greeting. `design/technology-choices.md` written and kept out of git.
2. **First deploy (D-116).** Secrets scan, production build, one commit on a feature branch, PR #1 merged to main (GitHub does not let an author approve their own PR; merged on the owner's instruction). The owner loaded production data from their own terminal after a host check. Product photos stay out of git (database only).
3. **Eval set and traces (D-117).** New `ChatTrace` table, admin page `/admin/chats`, cost estimate, 34 then 48 eval cases with `npm run evals`. The first run found a real flaw (an unrelated product list for "dinosaur meat").
4. **Round 3 observations, one at a time (D-118 to D-130).** See PLAN.md section 5e-3. Results: chat only when logged in; Jinn settings block in Slots and settings; numbered markers replaced by link cards headed "For more info"; slot sources fixed (FAQ plus home page panel, never checkout); category lists and recipe links that open the recipes; slot-change answered from the FAQ; order-status routing bug fixed; the owner's three-way scope rule (answer, ticket, decline) implemented with a coverage check; full-screen busy card drawn on the page body.
5. **Speed (D-120, D-121).** Measured: live warm pages 0.35 to 0.5 s, cold 1.2 to 2.5 s, because functions and database were in the US; laptop about 240 ms per query. Moved to Singapore: new Neon database in Vercel storage (`neon-canary-canvas`, Free, sin1) with the default `neondb` as production and `freshcatch_dev` (created with `CREATE DATABASE`) as local; `vercel.json` pins functions to `sin1`; the Neon-managed variables are locked, so `APP_DATABASE_URL` and `APP_DIRECT_DATABASE_URL` were added by the owner and win in the app and the build. Result: live pages 138 to 218 ms logged in, local 211 to 699 ms.
6. **Second deploy.** PR #2 merged (Singapore, traces, evals, Jinn fixes, chat settings); live functions confirmed in `sin1`, data confirmed (23 products, 62 FAQs, pictures served).
7. **Third push (this entry's closing step).** Observations 4 to 10 fixes, the scope rule, the busy card fix, the "Test cards" hint removed from checkout (scheduled for this Thursday), documents updated (D-131).

8. **Verified live (after the third push).** PR #3 merged (merge commit `f2ca298`); the new build is live (the home page carries the slots anchor; functions run in `sin1`). Four Jinn questions asked on production as the demo customer: the mutton options list with its filtered-list card, the slots answer with the FAQ card and the home page slot card, "Recipe of pani puri" kindly declined with no ticket and no cards, "who won the cricket match" declined; replies took 135 to 784 ms.

## Files created / changed (main ones)
- New: `scripts/setup-database.mjs`, `vercel.json`, `prisma/run-evals.ts`, `prisma/sync-faqs.ts`, `src/shared/rules/jinn-text.ts`, `jinn-eval-cases.ts`, `jinn-eval.test.ts`, `jinn-cost.ts`, `src/shared/content/policies.ts`, `src/backend/services/admin/chat-traces.ts`, `src/app/admin/chats/page.tsx`, `src/frontend/views/admin/AdminChatsView.tsx`, `src/frontend/views/PolicyView.tsx`, `src/frontend/components/ui/BusyOverlay.tsx`, migration `chat_trace`, `logs/evals/*`.
- Changed: Jinn (`tools.ts`, `fallback.ts`, `ai.ts`, `chat.ts`), `ChatWidget.tsx`, `SettingsForm.tsx`, `settings.ts` (service and validation), `RecipePanel.tsx`, `HomeView.tsx`, `CheckoutForm.tsx`, `db/client.ts`, `scripts/vercel-build.mjs`, `globals.css`, `seed-data.ts`, the plan, README, future upgrades, decision log, test checklist.

## Decisions (IDs from DECISION_AUDIT_LOG.md)
D-112 order timing; D-113 cancellation and refund FAQs; D-114 customer FAQ and technology document; D-115 Jinn improvements; D-116 first deploy and production data; D-117 eval set and traces; D-118 round 3 batch; D-119 Jinn settings in admin; D-120 and D-121 Singapore move and APP_ variables; D-122 order status; D-123 and D-124 source cards and recipes of things we do not sell; D-125 scope rule; D-126 busy card; D-127 slot sources; D-128 category list; D-129 recipes; D-130 slot change; D-131 this push.

## Tests / checks run and results
- `npm run check` (typecheck, CSS, boundaries, 85 unit tests, themes) passes before each push.
- Jinn evals in basic mode on the dev database: 48 of 48 pass. AI mode not run (no key).
- Browser (headless Chrome): chat answers and source cards, recipe link landing on the open recipes, mutton list, slot answer, busy card, admin traces page, admin settings block.
- Live checks as a visitor: pages 200, 23 products, 62 FAQs, images served, functions in `sin1`; logged-in timings measured on live and local.
- Not verified: any AI call, "Use my location" prompt, invoice print preview, admin image upload form, review writing on a delivered order, a cold start after a long idle.

## Problems and resolutions
- Backspace characters in source files again (a `\b` typed into a Python string): found by a scan and replaced; lesson: write patches as raw strings or use the Edit tool for regexes.
- `npm run x -- --flag` loses the `--` in PowerShell, so seed and prune did not get their flags; run `npx tsx prisma/<script>.ts --flag` directly.
- A `DATABASE_URL` still set in the owner's terminal overrode `.env` and pointed a host check at production; clear it with `Remove-Item Env:DATABASE_URL` before trusting a check. The first production load ran against dev by the same mechanism and was harmless.
- The Vercel and Neon integration offered no prefix option and locked its variables; solved with our own `APP_` variables (reversible).
- Basic-mode keyword matching gave confident wrong answers and wrong tickets; replaced by a coverage check and a best-FAQ choice (D-125).
- The reply safety check turned a new "no recipe" message into a ticket because it contained "in stock today"; the wording was changed, the check stays.
- Checkout rate limit (too many attempts) hit while placing test orders in a loop; waited a minute and placed one.

## Open questions and next step
See "Open items at the end of 2026-12-17" in `DECISION_AUDIT_LOG.md` (O-6 to O-24) and `PLAN.md` section 5d. Due now: demo speed question (O-7), stock board decision (O-6). Reminders: Anthropic key Thursday evening and Friday morning (O-9). Next build step once the owner confirms: criteria work (spend cap, MCP and flows, defend document), then the remaining admin features, demo data and the demo script.

## Later on 2026-12-17: brief check, live tests, public-readiness (D-132 to D-138)
- Read the Evaluation 1 brief. Found: `CLAUDE.md` missing, repository private, README test list missing. The live clock showed Thursday 17 Dec, so submission closes tomorrow (Fri 18 Dec, 8:00 PM); the demo is Sat 19 Dec, 6 minutes between 2 and 4 PM.
- Demo speed (O-7) decided: option C, stay at Placed and add prepared demo data (D-132). Plan, 6-minute script and checklist are in a Claude doc: https://claude.ai/artifact/Ttf6ByNvYHD7pRBy7uAW9H. The demo data script and a 7-day revenue panel are not built yet.
- Wrote `CLAUDE.md` (approved, D-133). Ran about 50 live test cases against production with the seeded accounts and wrote the README test list (D-134, D-135). Data left on live: demo customer orders 2 to 5, one review, one hidden test product.
- Secret scan of 623 tracked files and all history: no keys or connection strings. Found the admin seed password public and working on live; added `prisma/set-admin-password.ts`, removed the password from the seed and README; the owner changed it on production and the old one now gets 401 (D-136). Co-author line kept (D-137). The owner keeps the Gmail address on a public repo and will make the repo private after the demo (D-138).
- Not done: demo data script, revenue panel, API key (owner), stock board decision (O-6), the three small Jinn choices (O-20). One brief mismatch to explain or change: stock drops by raw weight (net divided by yield), not the bought weight.

## Later still on 2026-12-17 (D-139 to D-144)
- Demo data script `prisma/seed-demo.ts` (58 fictional orders: 6 past days, the demo day, the day after), 7-day sales table on the admin dashboard, delivery day and slot on the customer's orders list. The stock-shortage use case was parked until after the demo (D-141) and its data removed.
- Verified on dev with the real code that a tomorrow order's stock plan equals the usual amount plus the raw weight needed including waste (D-142); then a full browser journey (D-144).
- New 6 to 8 PM slot for every store, and admin Add slot and Active switch per slot (migration `20261217125012_slot_active_and_evening_slot`). Stock check now depends on the delivery day: a tomorrow order is no longer blocked by today's leftover stock (D-143).
- Not done: admin customers and support-ticket screens (the owner asked to review the list before anything is built), production runs of the migration, FAQ sync and demo data (owner, after a host check), the Anthropic key, making the repository public (Fri 18 Dec).
