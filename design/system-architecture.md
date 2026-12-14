# System Architecture and Data Design

Source of truth for tables is `../PLAN.md` §1 (kept in sync with this file). This document explains how the pieces fit.

## 1. Component view
```
Browser (Next.js pages, chat widget, map)
   │  HTTPS
Next.js on Vercel ── Route handlers / Server Actions
   │   ├─ Auth.js (credentials, sessions)
   │   ├─ Catalogue / Cart / Checkout services
   │   ├─ Inventory service (reserve, release, consume)
   │   ├─ Order service (stage machine, demo advancer)
   │   ├─ Payment simulator
   │   ├─ Location service (Nominatim adapter, nearest store)
   │   └─ Agent service (provider adapter: Claude Haiku 5.5 | rule-based fallback)
   │
Prisma ── PostgreSQL (Neon)
External: Nominatim (reverse geocode), Anthropic API (optional), OSM tiles (demo map)
```
Rule: all business rules live in services under `src/server/`; route handlers and the agent tools call the same services (the agent never has its own data path).

## 2. Weight and money rules
- Grams (int) and paise (int) everywhere.
- Line price = round(price_per_kg_paise × net_g / 1000).
- Gross to reserve = ceil(net_g ÷ yield). Example: 500 g boneless chicken, yield 70% → 715 g gross.
- Variance band default −2%/+5% of net. Under band → credit = price of shortfall (ledger only). Over-pack never billed (D-009).

## 3. Stock model
- Batch: `on_hand_g`, `reserved_g`, constraint `0 ≤ reserved_g ≤ on_hand_g`.
- Reserve: `UPDATE batches SET reserved_g = reserved_g + :need WHERE id=:id AND on_hand_g - reserved_g >= :need`, FIFO by earliest `expires_on`, split across batches when needed.
- Consume at packing: `on_hand_g -= actual_gross`, `reserved_g -= reserved_for_item`; leftover reservation released.
- Every change writes `stock_movements`.

## 4. Order state machine
```
PLACED → CONFIRMED → PACKING → PACKED → OUT_FOR_DELIVERY → DELIVERED
   └────────┴──────────┘ cancel allowed (releases stock + slot); after PACKING only by staff with reason
```
Display labels: PACKING = "Being freshly cut", PACKED = "Packed fresh". Each transition writes `order_events` with `source` (STAFF / SYSTEM / DEMO_SIM).
Demo advancer: on read, compute due transitions from elapsed time and per-stage delays, apply through the same transition function.

## 5. Checkout transaction
Single DB transaction: validate cart and slot → increment slot `booked_count` conditionally → reserve stock → create order/items/event/payment(PENDING). Payment result (after the fake flow) moves to CONFIRMED or triggers release + CANCELLED/retry.

### 4a. NEEDS_ATTENTION (D-038)
`orders.needs_attention` is a flag, not a stage. Butcher "Report a problem" sets it with `order_items.problem_reason`, pauses packing, writes an event and creates a ticket. The demo advancer skips flagged orders. Staff cancel the line or order with a reason; the cancel path releases stock and slot. No automatic money movement.

## 4b. Demo daily rollover and stock rules (D-040 to D-042)
Runs on the first request of the day (Asia/Kolkata), guarded by a unique `(store_id, date)` row so concurrent requests run it once:
1. For each store, convert yesterday's remaining on-hand to `WASTE` movements (`END_OF_DAY_EXPIRY`).
2. Create new batches from `dark_stores.daily_stock_template` (about 70 kg gross per store: chicken 28, mutton 14, fish 20, prawns 8).
3. Open fresh slot instances.
Low-stock rule (cap confirmed, D-044): when `on_hand - reserved` falls to 20% of the product's starting stock, add one `RECEIVE` of 50% of starting stock; a unique `(store_id, product_id, date)` marker allows only one per day. Afterwards the product is sold out.
Wastage % = WASTE grams / RECEIVE grams, per store and category. Admin "Reset demo data" truncates demo orders and events, deletes demo-generated stores, and reseeds.

## 6. Location and store assignment
1. Coordinates (or manual city/pincode) → city, pincode (Nominatim adapter, cached ~24 h by rounded coordinates).
2. Nearest store by haversine distance.
3. Live: reject if distance > `service_radius_km`. Demo: if no store within the radius, auto-provision `FreshCatch – <City>` (flagged `is_demo_generated`, stock cloned from template).

## 7. Agent service
Provider adapter interface: `respond(messages, tools) → {text, toolCalls}`. Implementations: `ClaudeProvider` (key present), `RuleProvider` (no key). Orchestrator executes tools server-side with the session user, validates output, attaches citations. Details in `ai-agent-jinn.md`.

## 8. Security notes
- Authorisation checks in services, not only in routes.
- Admin routes require role ADMIN; settings changes audit-logged.
- Rate limits: login, chat, location lookup, checkout.
- No secrets in client bundles; `ANTHROPIC_API_KEY` server-only.
- Fake payments: only last4 / provider / fake transaction id stored.

## 9. Environments
| | Local | Vercel demo |
|---|---|---|
| DB | Neon dev branch (or optional docker-compose) | Neon main |
| Mode | `TRACKING_MODE` chosen in `.env` | `demo` |
| Key | optional | optional |
