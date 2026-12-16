# FreshCatch – Product Requirements Document (PRD)

Version 1.1 · 2026-12-14 · Status: approved for build (Phase 1 next). Reflects decisions D-001 to D-044; no open items.
Related: `../PLAN.md`, `../DECISION_AUDIT_LOG.md`, `system-architecture.md`, `ux-design.md`, `seo-sitemap-accessibility.md`, `ai-agent-jinn.md`, `scope-review.md`

## 1. Vision and purpose
FreshCatch is a hyperlocal D2C platform for fresh fish, chicken and mutton. Customers choose the product, cut and net weight (250 g, 500 g, 1 kg) and a same-day delivery slot. Dark stores hold perishable stock in gross kg, butchers cut to order, and an AI support agent (Jinn) handles customer questions.

This build is a demo / competition / portfolio product with a production-shaped design. All data is fictional. A `live` mode switch keeps the real-world rules available (D-013, D-014, D-024).

## 2. Goals and non-goals
**Goals**
1. A trustworthy storefront where weight, cut and price are always transparent.
2. Correct perishable inventory: gross/net weights, batches, no overselling.
3. A butcher-station workflow that records actual weights and handles variance.
4. A strictly role-locked, cited AI support agent.
5. Accessible (WCAG 2.2 AAA target) and discoverable (SEO) by design.

**Non-goals (this build):** real payments, real riders/GPS, SMS/email, guest tickets, reviews/ratings/AI summary, RBAC beyond Customer/Admin, subscriptions, combo builders, Eggs and Ready-to-Cook categories, marinade add-ons, express delivery, out-of-stock auto-credit. See `scope-review.md` and `../FUTURE_UPGRADES.md` (Phase 2 and Future split, D-039).

## 3. Users
| Persona | Needs |
|---|---|
| Customer (home cook) | Pick cut and weight, see the exact price, get it today, track it, ask for help |
| Admin / store staff | Enter daily stock in kg, manage prices and slots, pack orders, handle tickets |
| Evaluator / reviewer | Try everything from any Indian city without setup, in demo mode |

## 4. Functional requirements
IDs are referenced by tests. Priority: M = must (this build).

### 4.1 Accounts (M)
- FR-A1 Sign up with name, email, password; FR-A2 log in/out; FR-A3 roles CUSTOMER and ADMIN; FR-A4 protected routes (`/admin`, `/orders`, `/cart`, `/checkout`).
- Passwords hashed (bcrypt/argon2); rate-limited login.

### 4.2 Location and store assignment (M, D-028)
- FR-L1 Location prompt on first visit: "Use my location" (browser geolocation on click, server-side Nominatim reverse geocode, D-027) or manual city/pincode.
- FR-L2 Nearest dark store assigned; header shows "Delivering from FreshCatch – <City>".
- FR-L3 Demo mode serves any city/pincode (auto-provisioned demo store). Live mode enforces `service_radius_km` and shows "Not serviceable yet".

### 4.3 Catalogue, search, filter (M)
- FR-C1 Product list from DB showing only the assigned store's stock state.
- FR-C2 Search by name; filter by category, cut, price, in-stock; sort.
- FR-C3 Product page: cut selector, 250 g / 500 g / 1 kg selector, live price, stock badge, weight guide (gross vs net, yield, serves, approximate pieces).
- FR-C4 Prices per kg per product-cut (D-011); boneless costs more (admin validation).
- FR-C5 Categories: Chicken, Mutton, Fish, Prawns (D-035). Occasion tags: Biryani, Curry, Grill/BBQ, High-Protein/Keto, as filter chips (D-036). Skin-on / skin-off are separate cuts with their own price and yield (D-036).
- FR-C6 Sold-out handling (D-041): product stays visible as "Sold out for today" with next restock time, add-to-cart disabled with a text reason, cart lines flagged, checkout race shows a clear message with in-stock alternatives.
- FR-C7 Trust badges (never frozen, 0-4 C chilled cold chain, cut after order, certification-style badges) with no licence numbers; in demo mode the footer ends with one disclosure line that these are fictional samples (D-034).

### 4.4 Cart and checkout (M)
- FR-K1 Cart stored in DB per user. FR-K2 Stock re-validated at view and at checkout.
- FR-K3 Address form with "Use my location".
- FR-K4 Slot picker with cutoff and capacity (default cutoff 120 min, capacity 10 per slot, admin-editable; D-010, D-029). Live mode after last slot: "Closed for today" banner, cart kept (D-025).
- FR-K5 Fake payment (D-015, D-023): Cards, Digital Wallets (GPay, PhonePe, Paytm, BHIM…), Net Banking, COD; multi-step fake flow before result; test mode banner; failure releases stock and slot.
- FR-K6 Atomic reservation of yield-derived gross kg plus slot capacity in one transaction (D-012).
- FR-K7 Delivery fee and minimum order value per store, admin-editable; shown in cart, checkout and invoice (D-037).
- FR-K8 Optional per-item cut note ("small pieces") carried to the butcher ticket (D-037).
- FR-K9 Address book: save, label, edit and default addresses (D-037).
- FR-K10 Price is fixed at checkout; over-pack never charged; under-pack beyond band creates a credit (D-009, D-033).

### 4.5 Orders and tracking (M)
- FR-O1 Order history and detail. FR-O2 Stage timeline: Placed → Confirmed → Being freshly cut (PACKING) → Packed → Out for delivery → Delivered, or Cancelled.
- FR-O3 Slot, ETA window, store, packed weights, credits shown.
- FR-O4 `live`: staff change stages. `demo`: automatic stage advance after configured delays using the real services, events tagged `DEMO_SIM`; simulated rider map labelled "Demo simulation" (D-013, D-014, D-022).
- FR-O5 Reorder: "Order again" re-adds an order's items to the cart (stock permitting).
- FR-O6 Printable, accessible invoice view per order (D-037).
- FR-O7 Orders flagged NEEDS_ATTENTION show a clear status line to the customer; demo auto-advance skips them (D-038).

### 4.6 Admin (M)
- FR-M1 Daily stock entry in kg (creates batch); FIFO by expiry; waste/adjust with reason; expiring-soon list.
- FR-M2 Catalogue and bulk price editing; yield and tolerance per cut.
- FR-M3 Slot templates and settings (cutoff, capacity, hours, radius), chat toggles.
- FR-M4 Orders list and status control; cancel with reason.
- FR-M5 Butcher station: queue, target net, gross to pull, batch, actual gross and packed net entry, variance band, credit on under-pack (D-009).
- FR-M6 Support tickets list/reply. FR-M7 FAQ editor. FR-M8 Reset demo data (demo mode only, audit-logged, D-022).
- FR-M9 Store selector across all admin screens.
- FR-M10 Butcher "Report a problem" per line (spoiled / short stock / other): flags the order, pauses packing, auto-creates a ticket; staff cancel the line/order manually with a reason (D-038).
- FR-M11 Wastage dashboard: wastage % per store and category against an editable target (default 10%), expiring-soon list (D-042).

### 4.7 FAQ (M)
- FR-F1 `/faq` accordion, categorised, searchable, deep-linkable; same content feeds the agent (D-021).

### 4.8 AI support agent "Jinn" (M, D-016, D-019, D-020, D-026)
- FR-J1 Logged-in users by default; admin toggle for guests (FAQ/stock only, no tickets).
- FR-J2 Three tools only: `search_website_kb`, `get_user_orders`, `create_support_ticket`.
- FR-J3 Role-locked to FreshCatch support; refuses everything else.
- FR-J4 Answers grounded in tool data with citations; unanswerable or complaints → human handoff plus ticket.
- FR-J5 Never promises refunds, credits or compensation.
- FR-J6 With a Claude key: full agent (Haiku 5.5). Without: rule-based fallback (FAQ, stock, orders, issues → ticket).
- FR-J7 Rate limits and daily spend cap.

### 4.9 SEO and accessibility (M, D-031)
See `seo-sitemap-accessibility.md`.

### 4.10 Demo mode behaviour (M, D-013, D-014, D-022, D-024, D-028, D-040 to D-042)
- Every order writes real data through the real services; only time, payment outcome and rider position are simulated.
- Serves any city/pincode; auto-provisions `FreshCatch – <City>` stores; slot cutoff 15 min; higher chat limits.
- Orders auto-advance on configured delays, tagged `DEMO_SIM`; flagged orders are skipped.
- Daily rollover (first request of the day, Asia/Kolkata): unsold stock written off as WASTE, new batches from the store template (about 70 kg gross: chicken 28, mutton 14, fish 20, prawns 8; assumptions, not measured data).
- Low-stock top-up at 20% of starting stock, +50%, capped at one per product/store/day (confirmed, D-044); then sold-out shows gracefully.
- Admin "Reset demo data" button: full wipe and reseed, demo mode only, audit-logged.
- Footer disclosure line that the site is a demo with fictional data.
### 4.11 Legal and information pages (M, D-037)
- Privacy notice (location lookup, chat storage, delete-my-chat), delivery and cancellation policy, terms, accessibility statement, about.

## 5. Non-functional requirements
| Area | Requirement |
|---|---|
| Correctness | Money in integer paise, weights in integer grams; no oversell under concurrent checkout |
| Security | Server-side authorisation on every route/tool; secrets only in env; no card data stored; input validation; CSRF/session protection by Auth.js |
| Privacy | Coordinates not stored; Nominatim disclosure in privacy notice |
| Performance | LCP < 2.5 s on 4G for product pages; images optimised |
| Accessibility | WCAG 2.2 AA minimum everywhere, AAA targeted |
| Operability | `.env.example`, migrate, seed, local dev parity with Vercel + Neon; `/api/health`; structured logs for checkout and agent calls |
| Time | Stored in UTC; shown and cutoffs computed in Asia/Kolkata |
| Quality | Automated tests: weight/price maths, concurrent reservation, payment failure paths, Jinn red-team suite, axe accessibility checks |
| Indexing | `SITE_INDEXABLE` flag; off for local/preview builds |
| Auditability | `order_events`, `stock_movements`, `audit_log`, decision log |

## 6. Success metrics (demo)
- A new evaluator from any city can sign up, find a product, order, pay with a fake method and see tracking in under 3 minutes.
- 0 oversells in a 50-concurrent-checkout test on the last 2 kg.
- Jinn red-team suite: 100% of off-topic/role-change/refund-promise cases refused or escalated.
- Lighthouse accessibility ≥ 95 and axe: 0 serious violations on core pages.

## 7. Assumptions and constraints
- Fictional data; test emails on `.test`.
- Free tiers (Vercel, Neon); Claude key optional.
- Nominatim fair use (≈1 req/s) acceptable at demo scale.

## 8. Risks
| Risk | Mitigation |
|---|---|
| Pincode from reverse geocode missing/wrong | Editable fields, manual fallback, measured in testing |
| Demo auto-advance diverges from real data | Same service code path, `DEMO_SIM` tag |
| AAA conformance gaps (map tiles, third-party) | Text alternatives, documented exceptions |
| Chat abuse / cost | Rate limits, spend cap, login required |
| Trust claims (FSSAI, Halal, antibiotic-free) being untrue for a fictional store | Show as clearly labelled demo content, no fake licence numbers |

## 9. Release phases
Phases 1–8 as in `../PLAN.md` §5. Phase 2 and future items in `scope-review.md`.


---

## Update 2026-12-16 (what changed since this document was written)
This document still describes the interim design in places. The built product differs as follows (decisions in `../DECISION_AUDIT_LOG.md`):
- **Stores:** eight metro stores (Hyderabad, Bengaluru, Pune, Delhi, Kolkata, Mumbai, Chennai, Ahmedabad), each with its own fish sourcing and a delivery radius; a place outside every radius sees the nearest store and can browse it but cannot check out; the delivery address decides the store (D-087, D-088, D-095).
- **Catalogue:** 23 products, three sizes of picture per uploaded photo, a picture per cut, drawn pictures until photos exist (D-096, D-099).
- **Shopper:** password rules (D-091), required-field checks before any server call (D-090), cancel until packing starts with a required reason (D-093), reviews and ratings by delivered buyers with a "Customers say" summary (D-097, D-098), FAQ, Privacy and Accessibility pages.
- **Admin:** picture upload for products and cuts; plain stock wording ("In store", "Reserved for orders", "Available", "Remove spoiled stock").
- **Open decisions:** stock board vs the brief's "500 g drops 0.5 kg" (`stock-board-plan.md`), demo speed.
