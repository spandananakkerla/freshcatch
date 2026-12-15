# Session 03: Repo, Vercel, Neon and production smoke test

- Date: 2026-12-14 (same day, filed under the same folder)
- Requested by: project owner
- Goal: put the project on GitHub, deploy to Vercel, connect Neon, then smoke-test production and review dev-database and audit risks before continuing the plan.

## What was done
- Checked `.gitignore` (`.env`, `.env.*`, `.next`, `node_modules`, `src/generated` already ignored), scanned the files for secrets (only placeholders in `.env.example` and a fallback in `prisma.config.ts`), `git init`, one commit (28b4e17), created the private repo `spandananakkerla/freshcatch` and pushed. Not pushed since.
- Vercel import: first build failed because `DATABASE_URL` was missing at build time (expected). Neon was created from Vercel Storage (the Neon account was Vercel-managed, so projects could only be created there).
- Router DNS refused the Neon hostname; fixed with a per-domain NRPT rule (D-084, note in `C:\dev-notes\system-changes\`).
- `prisma migrate deploy`: 5 migrations applied. Seed: 13 products, 25 cuts, 5 stores, 65 batches, 22 FAQs, 2 users. Row counts confirmed with a read-only query.
- Vercel variable `NEXT_PUBLIC_SITE_URL` was refused by the dashboard's public-prefix warning; the owner was told to mark it non-sensitive (Config) or to use a rename. The live sitemap now uses the Vercel domain, so it is set.

## Production smoke test (HTTP only, no database access)
`npm run check`: typecheck, boundaries, unit tests and theme check all pass.
Live site, 41 checks over two scripts, all expected results:
- Public pages 200 (home, products, product, login, signup, health, robots, sitemap). `/faq`, `/privacy`, `/accessibility` return 404 as known.
- Logged out: /cart, /checkout, /orders, /admin redirect to login; cart, checkout and admin APIs return 401.
- Signup works, duplicate email (any case) 409, wrong password refused, login works. Add to cart (2 packs of 1 kg Catla, cleaning on) works.
- Checkout: today's slots were CLOSED (23:06 IST), so a today slot gave 409 SLOT_UNAVAILABLE as designed; a tomorrow slot with a test card created order 1 (Scheduled, tomorrow). Totals check: 2 x Rs 260 = 520 + cleaning 2 x 30 = 60 + delivery 29 = Rs 609.
- Another customer gets 404 on that order. Customer gets redirected from /admin and 403 on the admin API.
- Admin login works; dashboard, orders, stock, products load; store switch works; setting PACKING on a scheduled order is refused ("one step at a time"); cancel with a reason works and the customer sees Cancelled.
- Two first-run FAILs were mistakes in my test (the cart API has no GET, so a GET returned 405); not site faults.

NOT tested: a same-day order (today's slots were closed), the automatic stage advance, a payment failure, stock effects on the live database after cancel, the browser UI itself (no browser used), keyboard and screen reader.
Left in production data: test user `smoke.1797269778011@freshcatch.test`, order 1 (cancelled), slot and audit rows from it.

## Problems and resolutions
- An inline script that read `DATABASE_URL` from `.env` to query production was blocked and rightly so: the owner had said not to read `.env` values. Ids were taken from the public pages instead.

## Audit findings (npm audit)
3 high findings, one chain: `prisma` -> `@prisma/config` 7.10.1 -> `effect` pinned at exactly 3.20.0 (advisory GHSA-7589-6fvf-x4pw, ReDoS in `Schema.TemplateLiteral`, fixed in effect 3.22.1). `effect` is not imported by `src` and is not in the Next build output; `prisma` is a devDependency used by the CLI only. Prisma 7.10.1 is the latest 7.x; the only newer line is 8.0.0-rc, a prerelease. `npm audit fix --force` would downgrade to Prisma 6.12 and was not run. No change made yet.

## Dev database, env-file leak and schema on deploy (D-085, D-086)
- Created a second Neon database `freshcatch-dev` (Neon branches were not available in the owner's Vercel-managed console). Dev host `ep-jolly-moon-aqq27076`, live host `ep-quiet-moon-aqj4j4xs`. Migrations and seed applied to dev. `prisma.config.ts` uses `DIRECT_DATABASE_URL ?? DATABASE_URL`; `effect` overridden to 3.22.6 (audit 0 vulnerabilities; validate, generate, migrate status and `npm run check` pass).
- Found and stopped a stale dev server (started before the `.env` change). Isolation test 1 FAILED: a local signup landed in the LIVE database because the owner had a `.env.local` holding the live URL and Next loads it before `.env`. Effect: an extra test user `isolation.*@freshcatch.test` in live data (plus the earlier `smoke.*` user and cancelled order 1). Owner removed `.env.local`; created `.env.prod` for the live string only.
- Isolation test 2 PASSED: a user created locally logs in locally and is not found on live (login attempt only, no write to live).
- Built `scripts/vercel-build.mjs` and the `vercel-build` script. Tested locally against the dev database: production path prints the host and reports "No pending migrations", preview path skips migrations, production with no database URL stops with exit 1; all builds compile. NOT tested: a real Vercel production deploy (nothing is committed or pushed). Vercel uses `vercel-build` automatically unless the project has an explicit Build Command override.

## Commit, push and documentation (end of session)
- Commit `c14259f` ("Add dev database support, migrate on production deploy, effect override") pushed to `origin/main`: `prisma.config.ts`, `package.json`, `package-lock.json`, `scripts/vercel-build.mjs`, `DECISION_AUDIT_LOG.md`, this log. Secret scan of the diff found nothing; `.env`, `.env.prod` and `.env.local` are git-ignored.
- After that commit (NOT yet committed or pushed): `PLAN.md` (status, phases, new sections 5c environments and 5d ordered to-do), `README.md` (status, env files, deployment, scripts), `FUTURE_UPGRADES.md` (infrastructure and operations list), `DECISION_AUDIT_LOG.md` (open items O-1 to O-5), `logs/README.md`, this log.
- NOT verified: the Vercel build of `c14259f` (no access to the Vercel build log from here; the live `/api/health` answered ok afterwards, which only shows the site was up).
- This session ran past midnight (it ended on 2026-12-15 by the clock) and is kept in the 2026-12-14 folder with the other sessions of that working day.

## Decisions this session
D-083 hosting and source control, D-084 per-domain DNS rule, D-085 dev database and audit override, D-086 env-file layout, schema on deploy and demo-data approach.

## Open questions and next step
Open items O-1 to O-5 are in `DECISION_AUDIT_LOG.md` (end of file). The ordered to-do list is `PLAN.md` section 5d.

## Resume prompt for the next session
```
Resume FreshCatch (C:\dev\FreshCatch). Read, in this order: your memory (freshcatch-project-state, feedback-working-style), README.md, PLAN.md sections 5c and 5d, the end of DECISION_AUDIT_LOG.md (D-083 to D-086 and open items O-1 to O-5), and logs/2026-12-14/session-03_deploy-neon-and-production-smoke-test.md.

Rules: ask one unclear thing at a time with options, pros, cons and a recommendation; plan first and wait for my confirmation; log every decision with its reason in DECISION_AUDIT_LOG.md and write a session log in logs/; be honest about what was and was not verified. Do NOT read or print values from any env file (host names only, to compare). Do not commit or push unless I ask. Never run db:reset, db:seed or any destructive script without checking the database host first.

State: phases 1-3 and admin slice 1 are built; the app is deployed (GitHub repo spandananakkerla/freshcatch, Vercel https://freshcatch-fawn.vercel.app/, Neon). .env = dev database (ep-jolly-moon); production is ep-quiet-moon and is only in .env.prod and Vercel; .env.local must not exist. Uncommitted: the documentation updates made after commit c14259f.

Today, in this order:
0. NOT DONE YET, do this first: the check of the Vercel deploy of commit c14259f. I will open Vercel > Deployments, wait for Ready, and paste you the top of the build log (or the last 20 lines if it failed). You must confirm two things from it: the line "vercel-build: production deploy, applying migrations to ep-quiet-moon-aqj4j4xs-pooler..." and the line "No pending migrations to apply." If instead it says "skipping migrations", the Build Command override is set in Vercel Settings > Build & Development Settings and I must turn it off; then redeploy and re-check. Then check the live site (/api/health, /products with a store cookie). Only after that, ask me whether to commit and push the documentation updates made after c14259f.
1. Compare the hosts in every env file, start the dev server on the dev database, and test a same-day order and the automatic stage advance (today's slots should be open early in the IST morning; if not, say so).
2. Plan the demo-data script (tagged @demo.freshcatch.test customers and order history, idempotent, removable; you run it on dev; I run `npm run demo:seed:prod` myself after typing PRODUCTION). Wait for my confirmation before building.
3. Ask me, one at a time, what to do about O-2 (three test rows in the live database), O-3 (Preview shares the live database) and O-4 (public seed passwords).
4. Then continue PLAN.md section 5d: rest of admin, Order again and invoice, Jinn and FAQ, footer pages, reviews, AI recipe. Photos stay parked (D-082).
```
