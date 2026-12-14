# Scope Review: Extended Feature List, Corrections and Additions

Status: SIGNED OFF item by item (D-033 to D-039); D-032 closed by D-039. Nothing here changes the approved build until each item is confirmed. "Now" = recommended for the current build, "Phase 2" = next iteration, "Future" = recorded only.

## 1. Triage of the extended feature list
### Smart discovery and customisation
| Feature | Recommendation | Note |
|---|---|---|
| Categories: Chicken, Mutton, Fish, Prawns | **Now** | Extends the category enum. Prawns carry size grades later. |
| Categories: Eggs, Ready-to-Cook | **Phase 2** | Don't fit weight/yield: sold by piece/tray/pack. Needs `sold_by` (WEIGHT/PIECE/PACK) on products. |
| Occasion filters (Biryani, Curry, Grill/BBQ, High-Protein/Keto) | **Now** | Simple tag table `product_tags`; filter chips. Also helps Jinn's suggestions. |
| Skin-on / skin-off | **Now** | Modelled as separate cuts (e.g. WHOLE_SKIN_ON), each with its own yield and price, so no new pricing logic. |
| Cut types, pack sizes 250 g/500 g/1 kg | **Done** | Already in the design (D-011). |
| Add-on marinades | **Phase 2** | Flat-price add-ons (not weight-based); needs an `addons` table and stock by unit. |

### Trust and hygiene
| Feature | Recommendation | Note |
|---|---|---|
| Badges: Never Frozen, 0–4 °C chilled, Cut After Order | **Now** | Config-driven badges; demo disclosure is one footer line in demo mode (D-034). |
| 100% antibiotic-free, FSSAI, Halal/Kosher, replacement guarantee | **Now as demo claims, disclosed in the footer (D-034)** | These are real-world legal/ethical claims. A fictional demo must not show fake licence numbers or imply real certification. Show badge text with a "Demo content" label; real deployment needs verified documents. |
| Weight guide: gross vs net, serving size, pieces | **Now** | Fields on `product_cuts` (see `ux-design.md` §5). |

### Hyperlocal delivery and tracking
| Feature | Recommendation | Note |
|---|---|---|
| Pincode/GPS hub detection | **Done** | D-027, D-028. |
| Express (60–90 min) vs scheduled | **Phase 2** | Needs live rider/butcher load estimates; current model is slots only (D-010). |
| One-click reorder | **Now** | "Order again" button (FR-O5). |
| Subscriptions | **Future** | Needs recurring job and wallet/payment authority. |
| Granular tracking labels (Confirmed → Freshly cut → Vacuum packed → Out for delivery) | **Now** | Relabel stages: PACKING = "Being freshly cut", PACKED = "Vacuum packed". No schema change. |

### Catalogue and inventory
| Feature | Recommendation | Note |
|---|---|---|
| Gross-to-net ratios, dynamic weight pricing | **Done** | D-008, D-011. |
| Combo/box builders deducting component stock | **Future** | Builds on stock model; needs bill-of-materials table. |
| Real-time stock across stores, FIFO, shelf life | **Done** | Per-store batches with FIFO by expiry. |
| Trimming/deboning wastage logs, margin | **Now (basic)** | `WASTE` movements + simple wastage report. True margin analytics: Phase 2. |
| Expiry alerts | **Now** | "Expiring soon" list on dashboard. |
| Flash clearance triggers | **Future** | Needs pricing-rule engine. |

### Operations and compliance
| Feature | Recommendation | Note |
|---|---|---|
| Butcher station queue with cut instructions | **Now** | Add per-item `cut_note` (e.g. "small pieces") on cart and order items. |
| Weight-variance billing adjustment (515 g vs 500 g) | **Conflicts with D-009, see §2** | |
| Geofenced zones, rider/insulated-bag tracking | **Future** | Radius per store is the current geofence. |
| Daily chiller temperature logs | **Phase 2** | Simple log table plus admin form is cheap; sensor integration is future. |
| FSSAI/Halal document storage | **Phase 2** | File uploads (needs storage); demo uses fictional placeholders. |
| Farm-to-order batch traceability | **Phase 2** | Add `supplier`, `lot_code` on batches; order-item → batch link exists via stock movements. |

### Support, subscriptions, RBAC
| Feature | Recommendation | Note |
|---|---|---|
| Support ticket queue | **Now** | FR-M6. |
| Instant wallet refunds | **Future** | Needs a wallet ledger; the agent still never promises money (D-016). |
| Analytics (wastage %, peak hours, top cuts) | **Phase 2** | Basic dashboard counts are Now. |
| RBAC (Super Admin, Store Manager, Butcher/Packer, Support Agent, Rider) | **Future** | Roles recorded in `FUTURE_UPGRADES.md`. Design now: keep `role` as an enum column and put checks behind a `can(user, action, store)` function so RBAC is a drop-in. |
| Reviews, ratings, AI summary of reviews | **Future** | Recorded in `FUTURE_UPGRADES.md`. Needs verified-purchase rule and moderation. |

## 2. Corrections and conflicts to resolve
1. **Variance billing conflict: RESOLVED, D-033 keeps D-009.** The extended list says "adjust invoice/wallet if packed weight is 515 g vs 500 g". Approved D-009 says the price is fixed, over-pack is never charged, and only under-pack creates a credit. Charging for the extra 15 g would raise the total after payment, which D-009 avoided. Recommendation: keep D-009. A wallet-based adjustment can come with wallets later.
2. **Trust claims.** See the table above: demo-labelled only.
3. **Replacement guarantee vs agent rules.** If a "100% replacement guarantee" exists as policy text, Jinn may quote it with a citation, but still must not promise it for a specific complaint; staff decide via ticket.
4. **Store count wording.** Earlier text said "a single seeded store"; the approved design is five seeded stores plus auto-provisioned demo stores (D-028). PLAN.md has been updated.
5. **Slot capacity** default is now 10 (D-029); earlier docs saying 15 were corrected in PLAN.md.

## 3. Additions I recommend
Decision D-037: items 1, 2, 4, 5, 6, 7, 8, 9, 10 are IN this build; item 3 (out-of-stock-at-packing policy) is deferred to future upgrades.

1. **Delivery fee, minimum order value and handling charge** per store (admin-editable). Realistic and cheap; shown in cart and invoice.
2. **Item-level cut notes** ("small pieces", "clean thoroughly") on the butcher ticket.
3. **Out-of-stock-at-packing policy**: if the butcher can't fulfil a line, mark the line short, auto-credit the line, notify in the timeline. Needs your sign-off because it touches money.
4. **Address book** (save multiple addresses with labels).
5. **Privacy notice** page covering location lookup and chat storage; delete-my-chat option.
6. **Invoice view** per order (printable, accessible HTML).
7. **Automated tests as a deliverable**: unit tests for weight/price maths, concurrency test for reservations, payment failure paths, Jinn red-team suite, axe checks.
8. **Observability basics**: structured logs for checkout and agent calls, an `/api/health` endpoint.
9. **`SITE_INDEXABLE` flag** (design/seo doc) so non-production builds never get indexed.
10. **Time zone handling**: store times in UTC, display and cutoffs in Asia/Kolkata.
