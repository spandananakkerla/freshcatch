# Session 01: Requirements clarification, plan, PRD and design docs

- Date: 2026-12-13 to 2026-12-14
- Requested by: project owner
- Goal: define FreshCatch (storefront, admin/butcher panel, AI support agent), clarify every open question one at a time, keep a decision audit log, and produce an approved plan before building.

## What was done
- Asked clarifying questions one at a time with options, pros, cons and a recommendation; recorded each answer.
- Wrote the implementation plan and refined it through five confirmations.
- After plan approval: created the PRD and design docs, this logs folder, SEO/sitemap/robots and WCAG AAA specification, and a scope review of the extended feature list.

## Files created / changed
- `DECISION_AUDIT_LOG.md` (D-001 to D-032)
- `PLAN.md` (approved; slot capacity updated to 10)
- `FUTURE_UPGRADES.md`
- `design/PRD.md`, `design/system-architecture.md`, `design/ux-design.md`, `design/seo-sitemap-accessibility.md`, `design/ai-agent-jinn.md`, `design/scope-review.md`
- `logs/README.md`, `logs/TEMPLATE.md`, this file (moved into the date folder `logs/2026-12-14/`, D-043)
- Later in the session: PLAN.md section 6 reduced to the one open item, PRD/UX/architecture/SEO/agent docs updated for D-033 to D-042, `FUTURE_UPGRADES.md` split into Phase 2 and Future

## Decisions
D-001 to D-044 (see audit log). The scope-review sign-off (D-033 to D-039) and demo stock rules (D-040 to D-042) were added after the docs were first written.

## Tests / checks run and results
None yet: no application code exists.

## Problems and resolutions
- Two path typos on edits were corrected on retry; no data lost.
- Extended feature list conflicts with D-009 (variance billing): flagged in `design/scope-review.md` §2, awaiting owner decision.

## Phase 1 (foundation), built later in the same session
- Created: `package.json`, `tsconfig.json`, `next.config.ts`, `prisma/schema.prisma` (26 models), `prisma/migrations/20261214000000_init/` (generated SQL + 7 hand-written CHECK constraints), `prisma.config.ts`, `prisma/seed.ts`, `prisma/seed-data.ts`, `src/lib/db.ts`, `src/lib/time.ts`, `src/config.ts`, `src/app/` (layout, home, globals.css with design tokens, `robots.ts`, `sitemap.ts`, `/api/health`), `.env.example`, `.env` (placeholder, git-ignored), `.gitignore`, `README.md`, `CREDITS.md`.
- Decision: D-045.
- Checks run and results:
  - `prisma validate` and `prisma generate`: pass.
  - `tsc --noEmit` and `next build`: pass.
  - Runtime smoke test: `/api/health` returns ok; `robots.txt` disallows all when `SITE_INDEXABLE` is unset; home page has `lang="en-IN"`, skip link, `noindex`, and the demo footer line.
  - Migration SQL applied to an in-memory Postgres (PGlite, outside the project): succeeds; CHECK constraints block `reserved > on_hand` and negative on-hand.
  - Seed run against that in-memory Postgres: 13 products, 25 cuts, 5 stores, 65 batches, 22 FAQs, 2 users. Every store totals 70 kg (chicken 28, mutton 14, fish 20, prawns 8); no boneless price below a whole-cut price; second run is refused as designed; the placeholder `DATABASE_URL` is refused.
- Not verified: anything against a real Neon database (none connected yet), auth, UI beyond the placeholder home page, accessibility testing (no real pages yet).
- Known issue: `npm audit` reports 3 high findings, all one dev-only chain (`prisma` CLI -> `@prisma/config` -> `effect` ReDoS, GHSA-7589-6fvf-x4pw). It is not in the runtime bundle. The suggested fix downgrades Prisma to 6.12 (breaking), so it was not applied.
- Header and footer link to pages not built yet (`/products`, `/faq`, `/login`, `/privacy`, `/accessibility`); they 404 until later phases.

## Phase 2 (accounts and catalogue), same session
- Created: `src/lib/{weights,weights.test,format,labels,rate-limit,auth,session,geo,store-context,catalogue}.ts`, `src/types/next-auth.d.ts`, `src/components/{Header,LocationBar,SignOutButton,StockBadge,ProductCard,PurchasePanel,AuthForms}.tsx`, pages `/`, `/login`, `/signup`, `/products`, `/products/[slug]`, `/admin`, APIs `/api/auth/[...nextauth]`, `/api/signup`, `/api/location`, `/api/store`; sitemap now lists products; `DATABASE_POOL_MAX` option.
- Decision: D-046.
- Checks run and results (against a local PGlite Postgres seeded with the Phase 1 data, not Neon):
  - 5 unit tests (weight/price maths, gross rounding, tolerance, credit) pass; `tsc` and `next build` pass.
  - Filters return the expected counts: all 13; prawns 2; search "rohu" 1; biryani 5; boneless 7; max Rs 300/kg 4; nonsense search 0. Price sort ascending starts Broiler, Rohu, Catla.
  - Stock states: forcing stock down produced "Sold out for today" (disabled cuts and packs), "Low stock" and a per-cut "(sold out)" where only 420 g gross remained; "In stock only" hid the sold-out product. Stock was restored afterwards.
  - Signup: validation errors returned per field; duplicate email (any case) rejected with 409. Login: wrong password 401; customer login works and `/admin` redirects customers to `/`; admin reaches `/admin`.
  - Location API with public landmark coordinates (not a user's): Charminar returned Hyderabad 500005; Marina Beach returned Chennai 600005 and, with no Chennai store, was assigned Bengaluru 286 km away with a demo note. Invalid coordinates rejected (400). Store cookie switches the catalogue to Pune.
  - Sitemap lists the 13 product URLs.
- Not verified: anything on Neon; the UI in a real browser by me beyond fetching HTML; keyboard and screen-reader behaviour, contrast, axe/Lighthouse (planned for Phase 7); the "Use my location" button's browser permission flow (only the API behind it was tested); auth against concurrent load.
- Known gaps: D-028 demo auto-provisioned stores, manual city/pincode entry, working "Add to cart" (all Phase 3); footer links `/faq`, `/privacy`, `/accessibility` still 404; the product "Cut" filter uses generic chicken wording for labels.
- Test harness note: the PGlite socket server accepts one connection, so the dev server ran with `DATABASE_POOL_MAX=1`. A direct SQL client collided with it once (ECONNRESET), so the first stock restore did not apply; I restarted the harness and restored it, and confirmed the totals (70 kg for store 1).

## UI redesign after owner feedback ("UI/UX looks completely off, no images")
- Took screenshots with headless Edge (Playwright core, outside the project) at 1280 px and 390 px to see the real result before changing it. Findings: grey letter tiles instead of images, flat grey hero, heavy filter panel, awkward mobile nav, weak card hierarchy.
- Rebuilt `globals.css` and the header, footer, home, product list, product card and product page; added `CategoryArt`, `ProductImage`, `Icons`. Filters are now a search bar plus category chips with a "More filters" disclosure. Mobile gets a menu button and a full-width location pill.
- Contrast script over 25 colour pairs: first run had 3 failures in the hero (eyebrow, lede and white text at the lighter end of the gradient); fixed by darkening the gradient end and lightening the text, and re-checked those pairs (all at or above 7.3:1). The full script was not re-run after the fix.
- Photo search on Wikimedia Commons (licence-filtered, results viewed on contact sheets): good fish, prawn and basa-fillet candidates, nothing clean for chicken or mutton, snapshot quality. None adopted. Decision D-047.
- Checked: typecheck and 5 unit tests pass; pages render at desktop and mobile widths in screenshots. Not checked: tablet widths, the open location dialog and the mobile menu in a screenshot, hover and focus states visually, keyboard navigation, a build after the redesign (the dev server is running on the same `.next` folder).
- Dev-only: the round "N" badge in screenshots is the Next.js dev indicator and does not ship.

## Style exploration (after the owner rejected the first UI), end of session
- Figma file "FreshCatch - UI style options": 12 boards (01 Classic, 02 Funky, 03 Heritage, 04 Retro, 05 Classy Line, 06 Dark Gourmet, 07 Farmers Market, 08 Editorial, 09 Coastal, 10 Pastel Pop, 11 Spice Bazaar, 12 Modern Glass). Boards 01-11 viewed in screenshots; board 12 was NOT visually verified because the Figma MCP call limit on the Starter plan was reached.
- `design/style-options/`: 18 HTML options (13-30) generated by `build.mjs` from `themes-a/b/c.mjs`, with `index.html` and `previews/`. All 18 viewed in browser screenshots. Contrast computed per text pair; body text at or above 7:1, a few large-heading accents between 6.3 and 6.9. Decisions D-050 to D-053.
- Fallback art switched to MIT-licensed 3D food illustrations (D-049); Pexels API keys were unavailable, so photos will come from manual downloads into `photos-inbox/` (D-049), deferred to the end of Phase 2.
- Process issues worth knowing: a few edits failed on mistyped paths and were retried; a shell heredoc with `python -` hung once and was stopped; screenshots from Figma come back as short-lived URLs that I download to view.
- Stopped for the night: dev server (port 3000) and the local PGlite dev database (port 5544). The dev DB data lives in the session scratchpad and can be rebuilt with the migration plus `npm run db:seed`. `.env` still holds the placeholder `DATABASE_URL`.

## Catch Board design (owner's own), later the same day
- Direct Figma access was blocked by the tool limit, so the owner exported three screens (`design/reference/`: desktop-home, mobile-home, mobile-product). Reviewed them: a layout concept, not just a skin. Findings and conflicts with earlier decisions are in D-054.
- Added 11 options: 31-32 (the design recreated, and an AAA-tuned version), 33-38 (board layout blended with Deep Sea, Old Butcher, Blueprint, Spice Bazaar, Nordic, Chalkboard), 39-41 (card layout with landed time, stock bars, slots-left and the cooking band). New layouts live in `design/style-options/layouts.mjs`, themes in `themes-d.mjs`. All 11 viewed in screenshots; one flaw fixed (sold-out items showed "Low stock").
- The recreation (31) uses colours estimated from small images; the AAA-tuned version (32) differs on purpose.

## Full blended design in five variants (owner request: all required pages, admin and Jinn)
- Built `design/blend/` (`build.mjs`, `index.mjs`): variants A Forest Ledger, B Chalkboard Night, C Spice Ledger, D Nordic Oat, E Deep Sea Board; 15 pages each (see D-055); open `design/blend/index.html`. 95 screenshots taken (desktop for all, mobile for home, product, checkout, Jinn). Viewed: home and product for all five variants, checkout/admin stock/Jinn/order detail/butcher station/filtered list for variant A, and mobile home/product/checkout/Jinn across variants. Pages not individually viewed in the other four variants: login, sign up, basket, payment flow, orders, FAQ, admin tickets (they share the same templates).
- Contrast computed per variant; fixed B's main button and D's grey on soft panels.
- Known rough spots: the mobile Jinn panel is taller than a phone screen in the capture (should be a full-height sheet in the build); full-page captures show the floating "Ask Jinn" button mid-page (a capture artefact).
- The command to build the files was first rejected as too long for the Windows shell and was redone as files.

## END OF DAY STATE (2026-12-14) and where to resume
**Where things stand**
- Decisions: D-001 to D-055 in `DECISION_AUDIT_LOG.md`. Only one question is open: Q20, the visual choice.
- Built and working (tested against a local stand-in Postgres, not Neon): Phase 1 foundation and Phase 2 (accounts, catalogue, filters, product page, store selection and "Use my location"). 5 unit tests pass. The Phase 2 UI uses an interim look and is not closed.
- Nothing is running: the dev server (port 3000) and the local dev database (port 5544) are stopped. The dev DB data was in temporary storage and can be rebuilt with `npm run db:deploy` (or the migration SQL) then `npm run db:seed`. `.env` has a placeholder `DATABASE_URL`.
- Not started: Phase 3 (cart, checkout, fake payments, demo-city stores), 4 (orders and tracker), 5 (admin), 6 (FAQ page and Jinn), 7 (tests and hardening), 8 (deploy).

**Design exploration produced today (all under `design/`)**
| What | Where | Status |
|---|---|---|
| 12 Figma boards (01-12) | Figma file "FreshCatch - UI style options" | Figma tool limit reached; board 12 never visually checked |
| 29 HTML single-page options (13-41) | `design/style-options/index.html` | viewed in screenshots; 31-41 come from the owner's Catch Board |
| Owner's Catch Board screens | `design/reference/` | reviewed, conflicts listed in D-054 |
| 5 full blended variants A-E (15 pages each + mobile) | `design/blend/index.html` | latest; contrast computed; selection pending |

**Next steps when the owner returns**
1. Owner picks a blended variant (A Forest Ledger, B Chalkboard Night, C Spice Ledger, D Nordic Oat, E Deep Sea Board), or names changes or a mix.
2. If the Catch Board structure is adopted, settle these one at a time (D-054): reviews/rating/AI summary (Future today), a priced "Clean and scale" option, the "Build my basket" AI feature vs Jinn's three tools, landed time and origin on stock batches, and the Notify button.
3. Apply the chosen design to the real app (tokens, header, board list, product page, footer) and re-run the contrast script and screenshots at desktop and mobile widths.
4. Owner downloads photos into `photos-inbox/` (Pexels website, Large size, keep file names); wire in with credits (D-049).
5. Close Phase 2 with an accessibility pass, then start Phase 3.
6. Owner to provide, at some point, a real Neon `DATABASE_URL` (in `.env`, never in chat). An Anthropic API key is optional (Jinn falls back without it).

**Things the owner may want to know about how the day went**
- Several edits failed because I mistyped a path and were redone; one shell command hung and was stopped; one command was too long for the Windows shell and was redone as files. None lost data.
- I told the owner "eight included, two skipped" for the recommended additions; the correct count was nine and one (corrected in D-037).
- Figma access ran out (Starter plan), so later work moved to HTML previews, and the owner's own Figma file could not be read directly, only through exported screenshots.
- Pexels API keys were paused, so photos are manual downloads.

## Open questions and next step
- Q20 (visual choice) is the only open question. Everything else needed to continue building is decided.
- Docs not yet updated for the Catch Board direction: `design/PRD.md` and `design/ux-design.md` describe the interim card-grid UI; update them once a variant is chosen.
