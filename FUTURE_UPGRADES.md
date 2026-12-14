# FreshCatch – Future Upgrades TODO

Split approved in D-039. Full triage and reasoning: `design/scope-review.md`.

## Phase 2 (next iteration, extends the current data model)
- [ ] Eggs and Ready-to-Cook categories, sold by piece/pack (`sold_by` field) (D-035)
- [ ] Marinade add-ons with flat prices (D-036)
- [ ] Express 60-90 min delivery alongside scheduled slots (D-032)
- [ ] Daily chiller/freezer temperature logs (D-032)
- [ ] FSSAI / Halal document storage (D-032)
- [ ] Batch traceability: supplier and lot code from farm to order (D-032)
- [ ] Analytics: wastage %, peak hours, top cuts, margin (D-032)

> Update (D-057): reviews, ratings, the AI review summary and the fish cleaning add-on are on the contest's ideas list, so they are now IN SCOPE (see PLAN.md section 5b), not future work. "AI recipe for this cut" is also in scope.

## Raised by the owner's Catch Board design (D-054), undecided
- [ ] "Landed at" time and origin on stock batches (needs `landedAt`, `origin`; extends the Phase 2 traceability item)
- [ ] "Notify me" back-in-stock on sold-out items (in-app flag only until a notification channel exists)
- [ ] Priced add-on such as "Clean and scale +Rs 30" (belongs with the add-ons item)
- [ ] "Build my basket" AI helper: free text to a reviewable basket from in-stock items (conflicts with Jinn's three tools, needs a decision)
- [ ] Customer reviews, rating and AI-generated summary (already listed under Future)

## Future (needs new systems)
- [ ] Roles and permissions (RBAC): Super Admin, Store Manager, Butcher/Packer, Support Agent, Rider (D-032)
- [ ] Product reviews and ratings, verified-purchase only, with moderation
- [ ] AI summary of reviews per product
- [ ] Subscriptions and recurring orders
- [ ] Wallet, instant refunds, two-way weight-variance adjustment (D-033)
- [ ] Combo/box builders that deduct component stock
- [ ] Flash clearance triggers for near-expiry stock
- [ ] Rider app, insulated-bag tracking, real GPS, push updates (SSE/WebSockets) (D-013)
- [ ] Out-of-stock-at-packing policy with automatic line credit and notification (D-037, D-038)
- [ ] Guest support tickets with spam protection: per-IP rate limits, CAPTCHA, "unverified" flag (D-026)
- [ ] Agent-approved small credits via a separate, capped tool (D-016)
- [ ] Pre-orders for next-day slots with next-day stock planning (D-025)
- [ ] Password-reset email and SMS/phone OTP login (D-005)
- [ ] Real payment gateway in place of the fake flow (D-015, D-023)
- [ ] Standalone UPI option, if wanted (D-023)
- [ ] Final agent name to replace the temporary "Jinn" (D-026)
