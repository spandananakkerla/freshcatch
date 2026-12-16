# Stock board: plan to match "buy 500 g, the stock drops by 0.5 kg"

Written 2026-12-16 for the owner's decision. Nothing here is built yet.

## The problem, with real numbers (dev order #5, Bengaluru, same-day)

The order: 2 packs of 500 g Broiler curry cut (yield 70%) and 1 pack of whole pomfret (yield 66%).

| | Before the order | After the order | Dropped |
|---|---|---|---|
| Broiler: raw chicken in store | 14.00 kg | 14.00 kg (1.43 kg now reserved) | 1.43 kg of raw is reserved for 1.00 kg bought |
| Broiler: what the board shows (best cut yield 75%) | about 10.5 kg left | 9.4 kg left | **about 1.1 kg for 1.0 kg bought** |
| Pomfret: raw fish in store | 3.00 kg | 3.00 kg (0.76 kg reserved) | 0.76 kg raw for 0.5 kg bought |
| Pomfret: what the board shows (yield 66%) | 1.98 kg left | 1.5 kg left | 0.5 kg (exact, because pomfret has one cut) |

Cause: the board shows free raw stock times the best yield of any cut (`catalogue.ts`, `leftNetG`). A cut with a lower yield uses more raw weight, so the board falls by more than what was bought.

## What the owner wants

- Customer sees simple kilos that fall by exactly what was bought.
- The yield model stays behind the scenes (butcher, admin), and is mentioned in one sentence in the demo.

## Option C (recommended): a sellable-kg ledger for the customer board

- Per product and store, per day: board left = sellable start - sellable sold.
  - sellable start = raw received today (minus spoiled stock removed) x the best cut's yield.
  - sellable sold = the net grams of today's orders that are not cancelled (net grams = pack size x packs).
- Placing an order lowers the board by exactly the net kg bought, whatever the cut. Cancel puts it back. Delivery does not change the board (it was already counted).
- Raw stock is untouched: reservation, consumption and the checks that stop overselling still use raw weight. Each cut's "can I still add this?" limit stays raw-based, so nobody can buy more than the store physically has.
- Admin and butcher screens keep raw weight with the plain labels (available, reserved for orders, in store).
- No database change. One new query per page (net sold today per product), fast enough because it is one grouped query.

Numbers after the change (same order):

| | Before | After | Dropped |
|---|---|---|---|
| Broiler board | 10.5 kg | 9.5 kg | **1.0 kg for 1.0 kg bought** |
| Pomfret board | 1.98 kg | 1.48 kg | **0.5 kg for 0.5 kg bought** |

Known edge: if shoppers buy mostly a low-yield cut (boneless), raw stock runs out before the board reaches zero. The board would still show a little stock, while that cut shows "Not enough stock" on its own page. The cut-level limit is the exact one; the board is the headline.

## Option B: sellable-kg stock only

Admin enters sellable kg, stock is counted in sellable kg, yield used only to tell the butcher how much to cut. Exact everywhere and simplest, but it drops the gross/net model (D-008) and the daily gross entry the brief may require.

## Option A: keep raw-weight, explain it on screen

Board shows raw kilos and the order page says "You get 500 g; we take about 714 g". Honest but a 500 g order drops the board by 0.71 kg, so it does not literally match.

## Build steps for C (about half a day)

1. Change `catalogue.ts`: board left from the ledger; keep the per-cut raw limits.
2. One grouped query: net grams sold today per product for the store (not cancelled, not scheduled for later).
3. Count spoiled-stock removals in the start figure.
4. Unit tests for: exact drop for each cut, cancel restores, scheduled (tomorrow) orders do not move today's board, spoiled stock lowers the board.
5. Check on dev with a same-day order: board drop equals bought kg for chicken and pomfret.
6. Log the decision and add the one demo sentence to the demo script.

## Decision needed

C (recommended), B, or A.
