# Session 01: cities, reviews, images, FAQ pages and fixes

- Date: 2026-12-16 (began on 2026-12-15, ran past midnight; filed under its end date)
- Requested by: the FreshCatch owner
- Goal: test the site locally as customer and admin, work through the owner's 26 observations one at a time, then build what the contest brief still needs (more products with images, reviews and ratings, the review summary, admin picture upload), and keep the documents current.

## What was done
- **Walk-through of the 26 observations,** one item at a time with options and a recommendation. The owner's role instruction was saved to memory: Claude acts as Senior Product Manager, Senior Full-stack Developer and Architect, pushes back once with reasons, and the owner's decision then stands.
- **Speed (D-089):** measured about 240 ms per database query from India to the US region; ran the layout lookups at the same time, cached the store list and global theme for 15 s, shared the store lookup within a request. Added the swimming fish busy indicator and kept rows and buttons busy until the refreshed page arrives. Singapore move parked.
- **Stores and location (D-087, D-088, D-094, D-095):** 8 metros with per-city fish sourcing and radius; a place outside every radius shows the nearest store with a Browse button; checkout uses the same rule (within the radius or the city matches); city names and common spellings answered from our own data first.
- **Forms (D-090, D-091):** checks before any server call (checkout and signup), form resets only what depends on the store, same-city saved address, optional address name, password rules, one error per problem on signup.
- **Catalogue (D-092, D-096):** country chicken boneless; 10 new products (23 active); a drawn picture for every product.
- **Orders (D-093):** customer cancel until packing starts, reason required.
- **Reviews and summary (D-097, D-098):** review tables, delivered-buyers-only reviews, ratings display, rule-based "Customers say" summary and an AI path that turns on with `ANTHROPIC_API_KEY`; sample reviews; `npm run summaries:refresh`.
- **Images and list (D-099):** product and per-cut pictures stored in the database in three sizes, admin upload with server-side resizing, the right size in each place, the picture follows the cut; product list filtering and sorting in the browser.
- **Pages and wording:** FAQ, Privacy and Accessibility pages (they were 404); admin stock wording made plain; demo/test wording removed everywhere except the footer line; decline message reworded; FAQ answers rewritten.
- **Photos (D-100):** search list for all 23 products saved in `design/photo-search-list.md`; Wikimedia candidates were prepared, rejected by the owner and not used.
- **Documents:** `design/requirements-scorecard.md`, `design/stock-board-plan.md`, addenda to `design/PRD.md` and `design/ux-design.md`, README, PLAN (status and to-do), FUTURE_UPGRADES, CREDITS, decision log, memory.

## Files created / changed (main ones)
- New: `src/shared/rules/{area,city-match,password,signup,checkout-form,cancel,review,review-summary,product-filter}.ts` with tests; `src/shared/images.ts`; `src/backend/services/{images,reviews,review-summary,customer-cancel,faq,ttl-cache}.ts`; routes `/api/images/[id]`, `/api/admin/images`, `/api/products/[slug]/reviews`, `/api/orders/[id]/cancel`; pages `/faq`, `/privacy`, `/accessibility`; components `ProductArt`, `FishBusy`, `Stars`, `ReviewForm`, `CancelOrder`, `ImagePicker`, `ProductTop`, `ProductBrowser`; `prisma/refresh-summaries.ts`; migrations `reviews` and `product_images`.
- Changed: seed and seed data, checkout, location, catalogue and cart services, admin catalogue service, layout, product, cart and order views, README, PLAN, logs.

## Decisions (IDs from DECISION_AUDIT_LOG.md)
D-087 to D-100.

## Tests / checks run and results
- `npm run check` passes at the end: typecheck, boundaries, 51 unit tests, theme contrast. The boundary check caught one real mistake (a frontend view importing a backend type), fixed.
- API checks on dev with throwaway customers: cancel (401/400/404/200/409 cases), reviews (401/400/403/200, escaped text), the slot limit with three simultaneous checkouts, receive stock, admin add/edit/hide product, declined card, image upload (good, fake, oversized, customer), image sizes and caching, filter results for five filters.
- Not verified: anything that needs a real browser, any live AI call (no key), same-day cancel, a decline on live.

## Problems and resolutions
- Claims I had to correct: the cart is not tied to a store (items stay and are rechecked); broiler boneless already existed (the owner had opened Country Chicken); the location rule that failed in east Hyderabad.
- The dev server crashed twice from low memory (about 1.5 GB free) and twice held a stale Prisma client after migrations; restarted each time.
- A temporary scratch folder disappeared mid-session; scripts were recreated in a temp folder.
- Wikimedia Commons rate-limited a burst of requests; retried more slowly.

## Open questions and next step
Open items are listed at the end of `DECISION_AUDIT_LOG.md` (O-6 to O-15). Next: Jinn, then the AI recipe, phone number, product archiving and the rest of the admin (`PLAN.md` section 5d). Nothing was committed or pushed; about 100 files are changed since `992efd5`.

## Later in the session (appended)
- Owner decisions: demo speed stops at Placed and is parked until Thursday morning (D-101); archiving is closed, the hide switch is enough (D-103); the owner will download photos and asked for the Wikimedia candidates to be deleted (done, with the 2 test pictures in the dev database); reminders for the Anthropic key on Thursday evening and Friday morning recorded in the plan and memory.
- **Invoice (D-102):** `/orders/[id]/invoice` with a print / save as PDF button, linked from the order page; owner-only.
- **Jinn (D-104):** shared rules (`src/shared/rules/jinn.ts`), tools, basic engine, AI engine, coordinator, `/api/chat`, chat window; 10 new unit tests including red-team cases; API conversation checks in the no-key mode.
- **Problem found and fixed:** an edit with escaped backslashes had turned regex word-boundary markers into invisible backspace characters in `jinn.ts`; found by a failing test, fixed from byte values, and the whole project was scanned for stray control characters (none).
- Tests at the end: 61 unit tests pass, typecheck, boundary check and theme check pass.
- Not verified: the chat window and invoice print layout in a browser; any live AI call.
- **AI recipe (D-105):** `RecipeCache` table (migration `recipe_cache`), shared recipe check and 44 hand-written recipe pairs with tests, the recipe service and `/api/recipes/[cutId]`, the recipe panel that follows the chosen cut. Checks: 64 unit tests pass. Not verified: live AI generation, the panel in a browser.
- **Question answered:** a card layout like another shop's pre-booking page would suit the product list if real photos are added; advice recorded as O-16 (Cards / Board switch), not started.
- **Delivery phone (D-106):** `Address.phone` (migration `address_phone`), a shared phone rule with tests, the phone field and Home / Work / Other chips in checkout (the stretched buttons the owner saw are fixed), the number on the order page, invoice and admin order page. Verified through the API and a headless-browser screenshot of the checkout (a screenshot tool was built for this: it logs in, sets cookies through the browser debugging port and captures the page).
- **Assessment criteria recorded (D-107):** the "six things"; gap analysis and proposed order in `PLAN.md` section 5f.
- **Photos imported (D-099, D-100):** the owner's 42 photos matched to products and cuts by file name with `prisma/import-photos.ts` (`npm run photos:import`): 23 product pictures, 21 cut pictures, none unmatched. Resizing no longer enlarges small photos. Checked in a headless browser: the Hilsa page shows the photo and switches to the curry-cut photo, price and recipes when the curry cut is chosen. Photo sources and licences still to be recorded in `CREDITS.md`.
- **Owner's observations round 2 (15 points)** recorded in `PLAN.md` section 5e; being taken one at a time.
- **Slots and settings (D-108):** migration `slot_capacity_levels`, the shared capacity rule with tests, slot lists and checkout use the three-level rule, admin service, API and page `/admin/settings` with a navigation link. A first version timed out (40 slots, two database round trips each, 5 s transaction limit); rewritten to a handful of queries. Verified through the API and a screenshot.
- **Reviews (D-109):** the owner confirmed delivered-only.
- **GST and the invoice (D-110):** migration `gst` (`Order.gstItemsPercent`, `gstFeesPercent`, `DarkStore.gstin`), shared GST rules with tests (tax split, HSN/SAC, GSTIN check character, made-up GSTINs), GST settings and per-store GSTIN on the Slots and settings page, rates stored on each order, "includes GST" lines on checkout and the order page, tax invoice rebuilt. Made-up GSTINs were put on the dev stores with a targeted script, not the full seed.
- **Mistake and fix:** my invoice style edit left a stray `}` that broke the site's build (the owner saw the build error); fixed, and `npm run check:css` was added to `npm run check` so a stray brace is caught before the site is opened. A retried edit also doubled one line on the order page; removed.
- **Review edit and live field checks (D-111), order timing (D-112), cancellation and refund FAQs (D-113):** a saved review is a card with an Edit button; checkout fields are checked on leaving each field (verified in a headless browser); the demo order timeline follows the slot (the real service was run on a temporary order with a controlled clock, then the order was deleted); seven new FAQs and `npm run faq:sync`.
- **FAQ rebuilt and technology document (D-114):** the customer FAQ was rewritten from an analysis of the site (62 questions, 13 groups) and synced to dev with `--prune`; `design/technology-choices.md` written; `sharp` made an explicit dependency.
- **Jinn improvements (D-115):** slots, policies, recipes and stock as cited sources; warm greeting on opening the chat; English, Hindi and Hinglish in the basic mode (AI mode by instruction); polite decline and ticket rule clarified by the owner; `technology-choices.md` kept out of git.
- **Pushed and deployed (D-116):** PR #1 merged, production build Ready, production seed, FAQ sync and photo import run by the owner after a host check; live site shows 23 products, pictures and 62 FAQ questions.
- **Jinn eval set and traces (D-117):** `ChatTrace` table, admin page `/admin/chats`, 34 eval cases with `npm run evals` (34 of 34 in basic mode on dev; it found and fixed the "dinosaur meat" answer), cost estimate, Privacy page line about kept chat messages.
- **Round 3 observations (D-118):** Jinn slot, category, recipe and slot-change answers with correct sources; numbered references and a Sources list; chat only when logged in; full-screen busy card on placing an order; evals 37 of 37. Speed measured: live warm pages 0.35 to 0.5 s, cold 1.2 to 2.5 s; functions and database both in the US (iad1, us-east-1); local laptop about 240 ms per query.
- **Jinn settings in admin (D-119):** on or off, guest access, message limits on Slots and settings.
- **Singapore move started (D-120):** measured the slowness (US code and database), vercel.json (sin1) and a guarded database setup command prepared; waiting for the new Neon project.
- **Singapore dev database loaded (D-120):** local warm pages 0.2 to 0.45 s (was 0.6 to 4 s). Production load and Vercel variables still to do.
- **APP_ database variables (D-121):** production load done on Singapore; code prefers APP_DATABASE_URL; waiting for the owner to add the two variables in Vercel, then commit, PR and merge.
- **Singapore live (D-120, D-121):** PR #2 merged, functions in sin1, live pages about 0.2 to 0.3 s, live data verified (23 products, 62 FAQs, images).
- **Observation 3 addressed (speed measured: live pages 138 to 218 ms) and observation 4 (D-122): order-status answer plus a routing bug fixed.**
- **Jinn scope rule (D-125):** answer / ticket / decline, coverage check, 48 evals.
- **Busy card verified and fixed (D-126):** drawn on the page body so even the chat button is covered.
- **Observation 7 (D-127):** live slot source now links to the home page slot panel instead of checkout.
- **Observation 8 (D-128):** category options as a bullet list with a filtered-list link.
- **Observation 9 (D-129):** recipe answers verified in a browser, link lands on the open recipes.
- **Observation 10 (D-130):** slot-change question verified in a browser.
