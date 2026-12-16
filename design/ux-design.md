# UX and Visual Design

## 1. Principles
1. Trust through transparency: always show net weight, price/kg, cut, gross-to-net.
2. Freshness cues: time-stamped "cut after you order", slot clarity, honest stock states.
3. One clear action per screen; mobile first (most users order on phones).
4. Accessible by default (AAA targets, see `seo-sitemap-accessibility.md`).

## 2. Design tokens (AAA-safe starting palette)
Contrast for normal text must be ≥ 7:1, large text ≥ 4.5:1. Values below are starting points and are verified with a contrast script before use.
| Token | Value | Use |
|---|---|---|
| `--ink` | #12202B | body text on white (≈ 16:1) |
| `--bg` | #FFFFFF | surfaces |
| `--brand` | #0B4F6C | primary buttons/links on white (≈ 9:1) |
| `--brand-contrast` | #FFFFFF | text on brand |
| `--accent` | #8A1C1C | emphasis, sold-out, errors on white (≈ 9:1) |
| `--ok` | #1B5E20 | in-stock/success on white (≈ 8:1) |
| `--muted-ink` | #3D4A55 | secondary text (≈ 9:1) |
| `--focus` | #000 + 3px #FFD400 outline | focus ring (visible on any bg) |
Typography: system font stack or one webfont, base 18 px, line-height 1.6, max line length 70 characters, paragraph spacing ≥ 1.5× line-height (AAA 1.4.8). Status is never colour-only: icon + text.
Spacing/targets: interactive targets ≥ 44×44 px (AAA 2.5.5).
Motion: respects `prefers-reduced-motion`; no auto-playing motion except the demo rider map, which has a pause control and text equivalent.
Dark mode: separate token set, same contrast rules.

> **Style choice pending (D-050 to D-053).** The visual system below is the interim look currently in the app. Thirty alternative directions are documented: Figma boards 01-12 (file "FreshCatch - UI style options") and HTML options 13-30 in `style-options/` (open `style-options/index.html`). Once the owner picks one, this section is replaced by the chosen system.

### 2b. Visual system v2 (D-047, interim; supersedes the starting palette above)
Cream page (`#fff8f1`), white cards with soft shadows and 18 px radius, deep teal brand (`#0b4f6c`, `#083a50`), coral accent (`#ff8f73`, used only as a fill with ink text), ink `#14212b`, muted `#3a4854`. Category tints: chicken `#ffe2b8`, mutton `#f8d4d0`, fish `#cfe8f2`, prawns `#ffd9cc`. Headings Fraunces (serif), body Inter. Pill buttons (48 px min height), pill chips for categories, stock shown as a white pill with a dot and text. Product images: photo when available, otherwise an illustrated category tile. Contrast pairs are checked by script; all text pairs at or above 7:1, field borders at least 3:1.

## 3. Global layout
Header: logo · location bar ("Delivering from FreshCatch – Pune ▾") · search · cart · account · Jinn chat button. Skip links ("Skip to main content", "Skip to search"). Footer: FAQ, policies, privacy (incl. location lookup disclosure), contact. Breadcrumbs on deep pages.

## 4. Pages and states
| Page | Key components | States |
|---|---|---|
| Location prompt | Use my location, manual city/pincode, store result | permission denied, lookup failed, not serviceable (live), demo store note |
| Home `/` | hero + next slot, category tiles, "Fresh today" grid, trust strip, FAQ teaser | loading skeleton, no stock today, closed for today |
| Products `/products` | filters (category: chicken/mutton/fish/prawns; occasion: biryani, curry, grill/BBQ, high-protein/keto; cut incl. skin-on/off; price; in-stock), search, sort, grid | empty results, filters applied chips, loading, sold-out cards |
| Product `/products/[slug]` | gallery, cut radio group, weight radio group (250 g/500 g/1 kg), live price, stock badge, weight guide (gross→net, serves, pieces), add to cart, trust badges | sold out, low stock, cut unavailable |
| Cart `/cart` | items, edit weight/qty, totals, stock warnings | empty, stock changed, closed for today |
| Checkout `/checkout` | address (+Use my location), slot picker, payment method list, summary with store | slot full/closed, payment flow steps, failed payment with retry, success |
| Payment flow | method-specific mock screen → processing steps → result | card OTP, wallet approval, bank login, COD skip |
| Orders `/orders`, `/orders/[id]` | list, timeline, slot/ETA, packed weights + credit, store, reorder button, demo map | cancelled, delayed, demo vs live |
| FAQ `/faq` | search, category tabs, accordion (button + `aria-expanded`, panel region) | no results, deep link opens item |
| Chat (Jinn) | launcher, panel (`role="dialog"`), messages (`aria-live="polite"`), citation chips, quick prompts, escalate notice | logged out prompt, rate-limited, offline/fallback mode, ticket created |
| Auth | signup, login | errors inline with `aria-describedby` |
| Admin | dashboard, inventory, catalogue, slots, orders, butcher station, tickets, FAQ editor, settings | store selector always visible |

## 4b. Sold-out and edge states (D-041)
- Product card and page: "Sold out for today. Back tomorrow from 7:00 AM" (time from store hours); add-to-cart disabled with a visible text reason (not colour alone).
- Low stock: "Only 2 kg left today".
- Cart: affected lines flagged with a message and a "Remove" or "Reduce to available" action.
- Checkout race (stock gone between cart and pay): clear message, nothing charged, in-stock alternatives suggested.
- Store closed / no slots: "Closed for today, opens at HH:MM" banner, cart kept (D-025).
- Order needs attention (D-038): status line explains the team is checking; support ticket link.
- Not serviceable (live mode only): clear message, "Change location".
- Footer (demo mode): last line discloses fictional demo data (D-034).

## 4c. Additional screens (D-037)
Address book (list, add, edit, default), delivery fee and minimum order shown in cart and checkout, cut note field on the cart line, printable invoice `/orders/[id]/invoice`, privacy notice, accessibility statement, admin wastage dashboard, butcher "Report a problem" dialog (reason select, note, confirmation).

## 5. Weight guide component (product page)
Table: ordered net weight → approx. gross weight → yield %, serves (e.g. 500 g boneless ≈ 2–3 people), approx. piece count. Data fields on `product_cuts`: `serves_per_500g_min/max`, `pieces_per_500g_approx`. Text explains why gross differs from net.

## 6. Trust badges (demo content)
"Cut after order", "Chilled 0–4 °C cold chain", "Never frozen", plus policy badges. Rendered from a `trust_badges` config, with no licence numbers. In demo mode the end of the footer shows one disclosure line (D-034), e.g. "FreshCatch is a demo project. Stores, orders, payments and trust claims shown here are fictional samples." The line is hidden in live mode, where badges must come from verified settings and documents (see `scope-review.md`). The line is real text in the footer landmark, readable by screen readers.

## 7. Tracker design
Vertical timeline (list semantics, current step `aria-current="step"`), timestamps, ETA window text, packed weights table, credit line. Demo map is supplementary; every fact on it is also in text.

## 8. Content tone
Plain language (lower-secondary reading level, WCAG 3.1.5), short sentences, Indian English, ₹ with grouping (₹1,250), units spelled consistently (g, kg).


---

## Update 2026-12-16 (interface changes since this document was written)
- **Feedback on every action:** a swimming fish with a word that says what is happening ("Scaling...", "Weighing...", "Into the basket...", "Saving your review...", "Cancelling..."); the Pay button stays busy with stage words until the order page opens; the row shows the change at once.
- **Location dialog:** instant answer for a store city or a common spelling (Banglore, Bombay), a "nearest store" message with a Browse button outside a store's area, a note that cart items stay when the location changes.
- **Product page:** the picture follows the chosen cut; reviews, the "Customers say" box, and a review form for customers who have received the product.
- **Product list:** filters, search and sort answer instantly in the browser; the address bar follows them.
- **Checkout:** problems shown beside the field before anything is sent; the form resets only what depends on the store when the store changes; saved addresses outside the store's city cannot be chosen.
- **Pages added:** FAQ (open-and-close answers), Privacy, Accessibility.
