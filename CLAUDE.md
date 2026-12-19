# CLAUDE.md: rules and context for Claude Code on FreshCatch

This file collects the rules and context the owner gave Claude Code over the sessions in `logs/` (2026-12-14 onward). It was written down in one place on 2026-12-18 for the Evaluation 1 submission; the decisions behind each rule are in `DECISION_AUDIT_LOG.md`.

## The project
FreshCatch delivers fresh fish, chicken and mutton. A shopper picks the weight (250 g, 500 g, 1 kg; priced per kg) and the cut (whole, curry cut, boneless; boneless costs more), chooses a same-day delivery slot and buys with a fake payment. An admin updates daily stock in kg, adds and edits products and sees orders. All data is fictional.

Stack: Next.js 16 (App Router), React, TypeScript, Prisma 7, PostgreSQL on Neon (Singapore), next-auth (credentials), Vercel (functions in `sin1`). Live: https://freshcatch-fawn.vercel.app/

Read first: `README.md` (setup, scripts, test accounts), `PLAN.md` (the build plan, written before building; section 5d is the current to-do), `DECISION_AUDIT_LOG.md` (every decision D-001 onward, open items at the end).

## This is not the Next.js you know
This Next.js version has breaking changes. Before writing code that touches routing, caching, server actions or config, read the relevant guide in `node_modules/next/dist/docs/` and heed deprecation notices. (`AGENTS.md` carries the same rule.)

## How to work with the owner
- Ask unclear things **one question at a time**, each with options, pros, cons and a recommendation. Do not batch questions. Do not start building a phase before the owner approves the plan or says go.
- When the owner pastes a list of observations, take **one at a time**: show what changed, wait for confirmation, then the next.
- **Log every decision** with its reason in `DECISION_AUDIT_LOG.md` (new row D-nnn) and keep a session log in `logs/YYYY-MM-DD/` (template in `logs/TEMPLATE.md`).
- Act as a senior product manager, full-stack developer and architect, not an order taker. If a request should differ from what is best, say so once with the reason, pros and cons; if the owner persists, their decision stands.
- Be honest about what was verified: say plainly what was tested, what was seen in a browser and what was not. Keep replies short.
- **Never commit or push unless the owner asks.** Never merge a pull request on your own.
- **Branches (D-205):** one `feature/<name>` branch per feature, merged into `develop` (the staging site, its own database), and only `develop` is merged into `main` (live) by the owner. Never push or open a pull request into `main` from a feature branch. See `design/staging.md`.

## Secrets and databases (hard rules)
- Keys live only in `.env` (git-ignored) and in the Vercel project settings. Never put a key or password in chat, code, docs or logs. Never read or print values from env files; check only the host name of a database URL.
- `.env` is the only env file. Do not create `.env.local`. A `DATABASE_URL` set in the terminal overrides `.env`: clear it (`Remove-Item Env:DATABASE_URL`) before trusting a run.
- Before any seed, migration or script that writes data, check the database host (host name only) and say which database it is. Never run `db:reset`. Production changes (seed, data scripts) are run by the owner from their own terminal after a host check.
- Before every push, scan the repo and `logs/` for keys and passwords.

## Code structure (enforced by `npm run check:boundaries`)
- `src/app` thin routes only. `src/frontend` is everything the browser shows (no database, no backend imports). `src/backend` is everything on the server (no UI code). `src/shared` is pure code both sides use (types, rules, formatting; no React, no database).
- Money is stored in paise (integers). Weights are stored in grams. Times are stored in UTC and shown in Asia/Kolkata.
- Prices, slot limits, cut rules and cancel rules are decided on the server; the page only shows them.
- After a Prisma migration or `db:generate`, restart the dev server.
- `private/` holds the presenter's notes and design explorations and is git-ignored: never commit it. Production data scripts (`seed-demo.ts`, `fix-landed-times.ts`, `refresh-summaries.ts`) default to a dry run and need `--apply` plus the host guard.

## Product rules to keep
- Stock is reserved when an order is placed and used when it is delivered. A slot takes at most the configured number of orders (default 10); full slots cannot be picked.
- A customer may cancel only while an order is Placed or Confirmed, and must give a reason (D-093).
- Only a customer with a delivered order can review that product, once (D-109, D-111).
- Jinn (the support assistant) answers only from the store's own data and cites its sources: in scope and known, answer; in scope and unknown, make a ticket; outside FreshCatch, decline kindly (D-125). Every AI feature has a labelled fallback when there is no key or the AI fails.
- Admin pages and actions need the admin role on the server, even when the address is typed; a customer cannot see another customer's order.

## Checks before saying a task is done
- `npm run check` (typecheck, CSS check, boundaries, unit tests, themes) must pass.
- For anything visible, look at it in a browser; for Jinn changes run `npm run evals` (50 cases).
- PowerShell loses the `--` in `npm run x -- --flag`: run `npx tsx prisma/<script>.ts --flag` instead.
- Memory on the owner's machine is tight: keep throwaway scripts in `%TEMP%\fc-scratch` and do not leave dev servers running.
