# Session 01 (2026-12-18): tickets, lists, Jinn order and complaint checks, customers, cooking box, categories, landing times

- Date: 2026-12-18 (from about 01:30 to the morning, the submission day)
- Requested by: the owner (spandananakkerla), one observation or question at a time, with options and a recommendation each time
- Goal: finish the product for the submission (closes Fri 18 Dec 2026, 8 PM IST; code freeze 5 PM) and the demo (Sat 19 Dec 2026, 2 to 4 PM IST: 6 minutes of demo and 6 minutes of questions), deploy, refresh the production demo data, and get the repository ready to be made public.

## What was done
- Support ticket pages for customers and staff, with conversations, and a daily ticket limit (D-163).
- Orders and tickets lists show the newest 10 and "Show more" / "Show all"; admin orders across all of an admin's stores; admin tickets and orders paged; 12 demo tickets in every lifecycle state with conversations (D-164).
- Jinn: finds a typed order number and declines orders that are not the customer's (D-165); replies in the language of the latest message, checked in code (D-166); asks which order before a complaint becomes a ticket, and answers a general illness remark with no ticket (D-167); asks which order, or confirms the only one, before answering "where is my order" (D-171).
- Admin Customers list and detail, dashboard customer cards (D-168).
- The cooking box: dish to recipe to basket to cart (D-169), merged with the occasion buttons into one section (D-172); home page order; trust strip spacing (D-172, D-174).
- Admin Categories screen and real photos on the category cards, with a new table CategorySetting (D-174).
- About page, accurate cookie wording, no cookie banner, first automated accessibility audit with one fix (D-175).
- Landing time per product stored in the database and editable (product form and Add stock), origin prefilled, and the roll-over fix for every product showing the same landed time (D-176, D-177).
- Credits statement for the product photos (D-178); live review summary that upgrades on its own; summary rebuild script with a host guard and dry run (D-178).
- Design explorations (296 files, about 28 MB) and the presenter's notes moved out of git into `private/`; the logs stay in the repository for the examiners (D-170, D-173, D-174).
- Production: merged PRs #9, #10, #11 and #12 and checked each deploy on the live site; applied the demo-data script to the production database `neondb` after a dry run and host check (58 orders for 19 Dec, 12 tickets).
- Demo pack and Q&A notes (private, with a timed run sheet), Neon SQL cheat sheet with 14 read-only queries run against dev.

## Files created / changed
- New: `src/shared/rules/{paging,complaint,cooking,landing-times}.ts` and tests; `src/backend/services/{cooking,categories}.ts`, `src/backend/services/jinn/{complaint,order-ask}.ts`, `src/backend/services/admin/customers.ts`; admin pages for customers and categories; `src/frontend/components/product/CookingBox.tsx`, `ui/ShowMore.tsx`; `prisma/fix-landed-times.ts`; migrations `category_setting` and `product_usual_landing_time`; `src/app/about`.
- Changed: orders, support, admin orders, admin support, stock and product services; Jinn chat, AI prompt and fallback; the home page, footer, sitemap and styles; `prisma/seed-demo.ts`, `prisma/refresh-summaries.ts`, `prisma/seed.ts`.
- Documents: README, PLAN.md section 5d, FUTURE_UPGRADES.md, CREDITS.md, CLAUDE.md, `design/test-checklist.md`, `design/requirements-scorecard.md`, `DECISION_AUDIT_LOG.md` (D-163 to D-179).

## Decisions (IDs from DECISION_AUDIT_LOG.md)
D-163 to D-179. Each has its options and the reason.

## Tests / checks run and results
- `npm run check` (typecheck, CSS check, boundaries, unit tests, themes): 128 tests pass.
- Jinn evals against the AI mode (50 cases): 50 of 50 on one run, 49 of 50 on others; the occasional miss is the AI offering a ticket instead of raising one on an unanswerable question.
- Automated accessibility audit (axe-core, WCAG 2.0 to 2.2 A and AA rules plus best practice) over 22 rendered pages: one finding (a skipped heading level), fixed. Colour contrast, keyboard order, zoom and screen-reader behaviour were not tested, so WCAG AA conformance is not claimed.
- Live checks after each deploy: health, home, About, privacy, sitemap, admin pages redirect when logged out.
- AI usage: our own record about $0.20 (dev $0.155, production $0.046) against $0.60 in the Anthropic Console; the owner compares token counts in the Console.

## Problems and resolutions
- A backslash escape typed in a Python edit became a backspace character inside regular expressions three times; fixed each time and the tree is scanned for it (use the Edit tool for regexes).
- The reply check rejected the order lists Jinn builds from the customer's own records (order numbers are not tool figures); those replies now skip the figure check, with the safety checks kept.
- Every product showed the same landed time on production (a first visit after midnight capped them all at "now" and the next day copied it); fixed with a per-product value in the database and a one-off repair script, to run after 06:30 IST.
- Windows refused to move one design folder for a while; it was untracked and ignored first, then moved.
- An earlier statement that Jinn had no input length cap was wrong: it is 500 characters in the chat box and on the server.

## Open questions and next step
- Owner: make the repository public, submit the Google form before 9 AM, check the Anthropic Console usage, tell us where the photos came from, approve the production rebuild of review summaries (skipping Broiler Chicken) and a rehearsal review.
- Run the landed-time repair on dev and production after 06:30 IST (approved).
- Rehearse the 6-minute demo twice; run the README live test list on production.
