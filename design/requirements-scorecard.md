# Requirements scorecard

Written 2026-12-16; updated at the end of the day (reviews, summary, images, 23 products, FAQ pages and cancel now built). Source: the contest brief as recorded in D-057 and PLAN.md section 5b. The full brief text was not re-read; if the wording differs, this list needs a recheck.

Evidence levels: **Verified** = seen working (dev or live, by a script run this session or the 41-check live smoke test of 2026-12-14); **Built** = code exists but not exercised end to end; **Not built**.

## Update 2026-12-18
Built since this was written: customer and admin support ticket screens, admin Customers and Categories, all-stores orders, the cooking box (recipe to basket to cart), Jinn order and complaint checks, language following, an About page, editable landing times, and real category photos. Not met or not claimed: an MCP server and automated flows (criterion 02); a rendered-page accessibility audit (only automated structural checks and theme contrast were run, so WCAG AA is not claimed); the literal "500 g buys 0.5 kg of stock" wording (documented, D-008).

## Data to start with (brief)

| Requirement | Status | Evidence / gap |
|---|---|---|
| At least 20 products across fish, chicken and mutton | Met | 23 active (fish 10, prawns 2, chicken 7, mutton 4); 21 even without prawns (D-096). |
| Each has name, type, cuts with price per kg, image | Mostly met | Name, type, cuts and price: yes. Image: every product has a drawn picture and can have a real photo (admin upload per product and per cut, D-099); real photos are still to be downloaded by the owner (D-100). |
| Done when: boneless changes the price | Met | Boneless is the dearest cut for each product that has it (D-092). |
| Done when: a user buys 500 g and the stock drops by 0.5 kg | **Not literal** | Parked decision, `design/stock-board-plan.md`. |
| Done when: the slot and cut are saved with the order | Met | The order keeps the slot and each item's cut name and pack weight. |

## Who uses it (brief)

| Who | Needs | Status |
|---|---|---|
| Shopper | picks weight and cut, chooses a slot, buys | Met |
| Admin | updates daily stock, adds products (with pictures), sees orders | Met on dev; picture upload not seen in a browser |

## Minimum (8 core features)

| # | Requirement | Status | Evidence / gap |
|---|---|---|---|
| 1 | Sign up and log in | Verified | Live smoke test; dev. Password rules added (D-091). |
| 2 | Product list from the database | Verified | Live and dev. |
| 3 | Search or filter | Verified | Dev, this session: `?q=catla`, `?category=FISH`, `?cut=BONELESS`, and a no-result search all behave. |
| 4 | Product page | Verified | Live and dev. |
| 5 | Cart saved per user | Verified | Saved in the database; live and dev. |
| 6 | Checkout with fake payment | Verified | Live: card order placed. Dev: a declined card returns 402 and creates no order. Gap: decline not tried on live. The decline message was reworded to "Your bank declined this payment. Please try another card or payment method." The "Test cards" hint on the checkout page is to be removed on Thursday (O-8). |
| 7 | Order history | Verified | Dev, this session; another customer cannot open an order (404). |
| 8 | Admin adds and edits products | Verified (pictures: upload added, API-tested) | Dev, this session: add (200), edit (shown on the product page, price 310 visible), hide (customer gets 404). Live: pages viewed only. |

## The 4 rules

| Rule | Status | Evidence / gap |
|---|---|---|
| 250 g / 500 g / 1 kg, priced per kg | Verified | Live order: 2 x Rs 260 + Rs 60 + Rs 29 = Rs 609. |
| Cut choice (whole, curry cut, boneless), boneless costs more | Verified | Data checked this session: broiler boneless Rs 390 vs curry Rs 250; country boneless Rs 620 vs curry Rs 450 (D-092). |
| Same-day slot chosen by the user | Verified (dev) | Same-day order placed on dev; live only tomorrow slots so far. Slots close 2 hours before start. |
| Admin updates stock in kg daily | Verified (dev) | "Receive stock" tested on dev: a valid amount creates a batch (200), 5 g is refused with a clear message. |

## Open mismatch with the brief

| Item | Status |
|---|---|
| "A user buys 500 g and the stock drops by 0.5 kg" | **Does not match literally.** The customer board dropped about 1.1 kg for 1.0 kg bought (chicken curry cut, yield 70% vs board yield 75%); raw reserved was 0.715 kg per 500 g. Decision C / B / A parked for Wednesday evening: `design/stock-board-plan.md`. |

## Ideas from the brief

| Idea | Status | Evidence / gap |
|---|---|---|
| Roles and private pages | Verified | Live: customer refused on admin pages and API; another customer's order is 404. |
| Use my location | Built | API works; the browser permission prompt was never tried. |
| Slot limits (max 10 per slot) | Verified (dev) | Capacity 10, checked in one database step; unit test for "full at capacity"; three customers checking out at the same moment into a slot with one place left gave exactly one order and two "slot just filled up". |
| Cleaning add-on (Rs 30) | Verified | Live order included Rs 60 for 2 packs. |
| Reviews and ratings | **Built** (D-097) | Delivered buyers only, one review each, average, count and breakdown on the product page. API-tested on dev; not seen in a browser. |
| AI summary of reviews (3 or more reviews) | **Built, AI call untested** (D-098) | Rule-based summary works without a key, labelled "Summary from customer reviews"; with a key the AI writes it, labelled "AI-generated from customer reviews". Live AI call not tested (no key). |
| AI recipe for this cut (2 recipes, up to 5 steps) | **Built, AI call untested** (D-105) | Two recipes for the chosen cut on every product page; hand-written for all 44 product-and-cut combinations (tested), AI-written and saved when a key is set. Live AI generation not tried (no key). |

## Our own ideas

Built: demo-city stores (8 metros), landed time and origin per city, order tracker with automatic stages, customer cancel (D-093), the FAQ page. Jinn built (D-104; basic mode verified through the API, the chat window and the AI mode not yet seen). Not built: butcher station, Notify me. Parked: Singapore region, 45 cities.

## What to do next, by points (earlier list; see PLAN.md section 5d for the current order)

1. **Decide the stock rule** (parked to Wednesday evening). It is a core rule, so it counts more than any extra.
2. **Build the three missing ideas:** reviews and ratings, then the AI summary, then the AI recipe. All three are named in the brief.
3. **Close the weak spots in the minimum:** (receive stock and the slot limit were tested on 2026-12-16); still to do: a decline on live and "Use my location" in a real browser.
4. **Then our own ideas** (Jinn, butcher station).
