# FreshCatch

Hyperlocal fresh fish, chicken, mutton and prawns: pick the cut and net weight, get it in a same-day slot. A demo / portfolio project with fictional data. Built with Next.js, PostgreSQL (Neon), Prisma and Auth.js.

Project documents:
- `PLAN.md` approved implementation plan
- `DECISION_AUDIT_LOG.md` every decision with its reason
- `design/` PRD, architecture, UX, SEO and accessibility, AI agent design, scope review
- `FUTURE_UPGRADES.md` Phase 2 and future work
- `logs/` Claude session logs, one folder per date

## Status
- Phase 1 (foundation): scaffold, schema and migrations, seed data, health endpoint, `robots` and `sitemap`.
- Phase 2 (accounts and catalogue): sign up and log in, product list with search and filters, product page, location-first store selection ("Use my location" or city / pincode), design A (Forest Ledger) with a theme system (A and B).
- Phase 5 (admin portal), first slice: dashboard, orders with status control, daily stock in kg with planning for tomorrow, products add and edit, store-scoped access. See D-079.
- Phase 3 (cart and checkout): cart saved per user, fish cleaning add-on, slots with a per-slot limit, fake payment (card, wallet, netbanking, cash on delivery), atomic stock and slot reservation, order history and order detail, demo daily stock rollover, Today/Tomorrow delivery slots (tomorrow orders plan extra stock), order stages that advance by themselves in demo mode.
- Not built yet: order stage tracker (4), admin tools (5), FAQ page and the AI agent Jinn (6), reviews and AI recipe. See `PLAN.md` section 5.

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
Fill in `.env`:
- `DATABASE_URL`: your Neon connection string. It stays on your machine; never commit `.env`.
- `NEXTAUTH_SECRET`: any long random string (`openssl rand -base64 32`).
- `TRACKING_MODE`: `demo` (default) or `live`.
- `ANTHROPIC_API_KEY`: optional. Without it the support agent runs in the rule-based fallback mode.

Create tables and seed data (needs a real `DATABASE_URL`):
```bash
npm run db:deploy     # applies prisma/migrations (use db:migrate during development)
npm run db:seed       # 5 stores, 13 products, FAQs, today's stock, test users
npm run dev           # http://localhost:3000
```
Start over with `npm run db:reset` followed by `npm run db:seed`.

## Test accounts (fictional, seeded)
| Role | Email | Password |
|---|---|---|
| Admin | admin@freshcatch.test | FreshCatch-Admin-1 |
| Customer | customer@freshcatch.test | FreshCatch-Customer-1 |

Override with `SEED_ADMIN_PASSWORD` and `SEED_CUSTOMER_PASSWORD` before seeding any shared deployment.

## Scripts
| Script | Purpose |
|---|---|
| `npm run dev` / `build` / `start` | Next.js |
| `npm run typecheck` | TypeScript check |
| `npm test` | Unit tests (weights, prices, cart totals, slots, payment rules) |
| `npm run check:boundaries` | Fails if frontend, backend and shared break the folder rules |
| `npm run themes:check` | Contrast check (7:1) for every theme |
| `npm run check` | Typecheck, boundaries, unit tests and theme check together |
| `npm run db:generate` | Regenerate the Prisma client into `src/generated` |
| `npm run db:migrate` / `db:deploy` | Create/apply migrations |
| `npm run db:seed` | Seed fictional data |

## Modes
- `TRACKING_MODE=demo`: any city is served, orders advance automatically, simulated rider map, footer disclosure line. Every order still writes real data.
- `TRACKING_MODE=live`: staff move orders by hand, delivery radius is enforced, no simulation.
- `SITE_INDEXABLE=true` only on the public demo; otherwise `robots.txt` disallows everything and pages carry `noindex`.

## Notes and assumptions
- All data is fictional. Prices, yields and stock quantities are illustrative assumptions, not market data.
- Payments are simulated (test mode). Never enter real card details.
- Product photos are not yet added; the UI uses a neutral placeholder. Photos and `CREDITS.md` come with the catalogue work.
- Auth uses next-auth v4 (stable) with the Credentials provider.
