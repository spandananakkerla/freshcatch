# FreshCatch flows, as tables

For each flow: who acts, what the server checks, what changes in the database, and what the person sees. Everything on the server is decided by the server; the page only shows it. Money is in paise, weights in grams, times in UTC shown in Asia/Kolkata. Decision numbers (D-xxx) are in `DECISION_AUDIT_LOG.md`.

## 1. Choose a location

| # | Step | Who | What the server checks or does | Database / cookie | What the person sees |
|---|---|---|---|---|---|
| 1 | Type a city or pincode, or press "Use my location" | Customer or visitor | For "Use my location" the browser asks permission first; only the coordinates are sent. A typed place is turned into coordinates by OpenStreetMap (one lookup per second, cached 24 h) | Nothing stored | "Finding your location..." |
| 2 | Find the nearest store | Server | Straight-line distance to each store. Demo mode serves any place with the nearest store; live mode checks the store's delivery radius, and outside it the visitor may still browse (D-040, D-088) | none | Store name and city in the header |
| 3 | Remember the choice | Server | Sets the `fc_store` cookie for a year | cookie `fc_store` | Board, slots and prices are now that store's |

## 2. Today's Catch Board and stock numbers

| Number | Where | Calculation | Example (Broiler Chicken, 14.3 kg in store) |
|---|---|---|---|
| Free raw stock | Admin, Daily stock ("available") | on hand minus reserved, all of today's batches | 14.3 kg |
| Board "kg left" | Home board, product list | floor(free raw g x best cut yield / 100); one decimal under 10 kg | 14.3 x 75% = 10.7, shown "11 kg" |
| "Board shows up to" | Admin, Daily stock (D-183) | same rule as the board | 10.7 kg |
| Raw grams reserved by an order | Order item | ceil(net g x 100 / that cut's yield) | 500 g curry cut at 70% = 715 g |
| Price of an item | Order item | round(price per kg x net g / 1000) | 500 g at Rs 250/kg = Rs 125 |

Because the board uses the best yield, buying a lower-yield cut lowers the board by more than the net weight ordered (Broiler 500 g: whole 0.50 kg, curry cut 0.54 kg, boneless 0.65 kg).

## 3. Place an order (customer)

| # | Step | Server check | Database change | If it fails |
|---|---|---|---|---|
| 1 | Add to cart (cut, 250/500/1000 g, quantity, optional cleaning) | Logged in; the cut exists; the weight is a pack size; quantity limits | `CartItem` rows saved per user | Clear message, nothing saved |
| 2 | Open checkout | Cart not empty; stock for each line; store minimum order value | none | "below the store's minimum order value", or "sold out or low in stock" |
| 3 | Choose address and slot (today or tomorrow) | Address inside the delivery area; slot is open | none | "outside our delivery area", "slot no longer available" |
| 4 | Pay (card, wallet, netbanking, cash on delivery) | Card number valid (Luhn), expiry valid; the declined test card is refused | none | "Your bank declined this payment"; no order created |
| 5 | **One atomic step** | Remove the cart; take one slot place (`bookedCount < capacity`, one conditional update); reserve stock for each line; create the order, its items, the payment and the first event. Any failure undoes all of it | `SlotInstance.bookedCount +1`; `Batch.reservedG +` (earliest expiry first); `StockMovement` RESERVE; `Order` (PLACED); `OrderItem`; `Payment`; `OrderEvent` | "That slot just filled up" or "Some items just sold out"; nothing is charged or kept |
| 6 | Order page | The customer sees only their own orders (another customer's order is "not found") | none | |

Orders for tomorrow are saved with `stockPending`: stock is reserved on the delivery day, not at once.

## 4. Order stages (demo mode and admin)

| Stage | Demo mode: when | Admin portal | Stock effect |
|---|---|---|---|
| Placed | At checkout | | Reserved |
| Confirmed | 1 minute later | Admin can set it | none |
| Packing | At most 1 hour before the slot | Admin can set it | none |
| Packed | 1 minute after Packing | Admin can set it | none |
| Out for delivery | 1 minute later | Admin can set it | none |
| Delivered | When the slot starts | Admin can set it | The reserved grams are **consumed**: on hand and reserved both go down |
| Cancelled | Customer only, while Placed or Confirmed, with a reason | Admin can set it | The reservation is **released** and the slot place is given back |

Delivered orders are written without further stock change. Every stage change is an `OrderEvent` row (the timeline).

## 5. Cancel an order

| # | Step | Server check | Database change | What the customer sees |
|---|---|---|---|---|
| 1 | Press Cancel | Order belongs to the customer; status is Placed or Confirmed (D-093) | none | Reasons list |
| 2 | Choose a reason ("Other" needs a few words) | Reason is on the list | none | |
| 3 | Confirm | Re-checks status; releases stock and the slot place in one step | `Order` CANCELLED; `OrderEvent` with the reason; `StockMovement` RELEASE; `bookedCount -1`; payment refunded | "Cancelled by you: reason"; once packing starts, cancelling is refused |

## 6. Review and "Customers say" summary

| # | Step | Server check | Database change | What is shown |
|---|---|---|---|---|
| 1 | Open a product and write a review | Logged in; has a **delivered** order for the product; one review per product (it can be edited) (D-109, D-111) | `Review` | "Verified purchase" badge |
| 2 | Quick summary | Server builds a rule-based summary at once (shown with 3 or more reviews) | `ReviewSummary` | Summary within a second |
| 3 | AI summary | After the response, Claude Haiku 5.5 writes a better one; a format check allows one retry | `ReviewSummary` replaced; `AiUsage` cost row | A few seconds later, labelled "AI-generated" |
| 4 | No key, cap reached or AI error | | | The rule-based summary stays; every AI feature has a labelled fallback |

## 7. Admin adds stock

| # | Step | Server check | Database change | Effect on screens |
|---|---|---|---|---|
| 1 | Open Daily stock | Admin role checked on the server; the admin works in one of their assigned stores | none | Today's batches per product |
| 2 | Enter kg as received, origin, supplier, landing time | Between 0.1 and 500 kg; landing time is valid and not in the future | `Batch` created; `StockMovement` RECEIVE; `AuditLog` | Admin: available goes up by the full amount |
| 3 | Scheduled orders waiting for stock are allocated | Server | `reservedG` for those orders | |
| 4 | The board | Reads the same batches | none | "kg left" goes up by amount x best yield; landed time shows |

## 8. Jinn (support assistant)

| # | Step | Server check | Result |
|---|---|---|---|
| 1 | Customer types a question (up to 500 characters) | Rate limit per minute and per day; AI spend under the daily cap | AI mode, or basic mode if there is no key or the cap is reached |
| 2 | Understand the language | Decided in code from the latest message (English, Hindi, Hinglish) | Reply in that language |
| 3 | Answer from the store's data | Three tools: search FAQ and catalogue, the customer's own orders (the user comes from the server session, never from the model), create a ticket | Answer with source cards |
| 4 | Check the answer | Code checks every number and source against the tool results; one retry; then a verified rule-based reply | A reply the data supports |
| 5 | Decide | In scope and known: answer. In scope and unknown: make a ticket. Outside FreshCatch (eggs, jokes): decline kindly (D-125) | |
| 6 | Complaint | Asks which order and how it was stored before a ticket is made; a general illness remark gets no ticket and no medical advice | Ticket number and conversation |
| 7 | Someone else's order, injection attempt | "Order #250 isn't on your account", no details; rules are never revealed | `ChatTrace` records the verdict (ok, escalate, refuse) |
| 8 | Every turn | | `ChatTrace` (mode, language, verdict, tools, latency); `AiUsage` (cost) |

## 9. Support ticket (customer and staff)

| Step | Who | Server check | Database | Status |
|---|---|---|---|---|
| Raised by Jinn or by the customer | Customer | Daily ticket limit (20 in demo mode, 8 live) | `SupportTicket` (source: user, Jinn AI or Jinn basic) | Open |
| Reply | Staff in the admin portal | Admin role; staff for that store | `TicketMessage` | In progress |
| Close the case | Staff | | Status change | Resolved, then Closed |
| Customer sees it | Customer | Own tickets only | | Conversation on the ticket page |

## 10. Admin portal access and revenue

| Item | Rule |
|---|---|
| Who can enter | The admin role, checked on the server for every admin page and API call, even if the address is typed; a customer is sent home |
| Roles and permissions (D-190) | Each admin holds one role, a set of ticked permissions (for example `orders.cancel`, `stock.adjust`, `products.edit`, `team.manage`). Six built-in roles (Owner, Manager, Store operator, Catalogue, Support, Viewer) live in code; an owner can make more on the Team and roles page and tick any permissions. The menu, every page and every API call check the same keys. A page the role does not allow sends the person back to the dashboard with a notice. Sales figures need `overview.revenue` |
| Which stores | Each admin is assigned to stores and can switch between them; stock, slots and orders are per store. Customers and tickets are limited to the admin's stores unless the role holds `scope.all_stores` |
| Safety rules | Nobody changes their own role; only an owner gives, changes or removes the Owner role; at least one owner always remains; everyone except an owner needs a store; a role in use cannot be deleted; only an owner can put `team.manage` in a role |
| Dashboard figures | "Orders today", "Sales today" (cancelled orders are not counted), slot bookings, 7-day table by delivery day, low-stock list, all per store |
| Audit | Admin actions record who changed what, with before and after values (`AuditLog`) |

## 11. Demo data (for the examiners)

| Script | What it does | Safety |
|---|---|---|
| `prisma/seed-demo.ts` | Orders for the first three stores: a past week, the demo day (7 delivered, others in progress) and tomorrow; reviews and tickets | Dry run first; `--apply`; host guard; tagged rows |
| `prisma/seed-demo-stores.ts` | 7 orders in each other store | Only adds; skips stores that already have 3 or more |
| `prisma/backfill-demo-stock.ts` | Makes today's stock agree with today's demo orders: delivered orders use stock, in-progress orders reserve it | Run once after the seeds; repeat runs change nothing; `--skip-first-store` |

## 12. Team safety, masking, moderation, passwords and downloads (D-191 to D-196)

| Feature | Who | What the server checks | What changes | What is seen |
|---|---|---|---|---|
| Dashboard charts (D-191) | Roles with `overview.revenue` | Orders counted by delivery day, cancelled left out of sales; customers and tickets follow the store scope; Jinn and AI figures need `chats.view` | Nothing (read only) | Metric cards and charts: sales per day, status, payment, top products, categories, slots, cancel reasons, stores, tickets |
| Switch access off or on (D-192) | An admin with `team.manage` | Own password again; not yourself; an owner only by an owner and only while another active owner remains | `User.adminActive`; audit row | The person cannot open the portal; their role and stores are kept |
| Every team or role change (D-192) | An admin with `team.manage` | Own password again (wrong passwords limited to 8 in 10 minutes) | The change; audit row | A confirmation dialog asks for the password |
| Contact masking (D-193) | Roles without `customers.contacts` | Masked on the server before sending; no search by email or phone | Nothing | `c••••••@domain`, `••••••3210`, `••••••••` for the address |
| Hide or show a review (D-194) | `reviews.moderate` | A reason of a few words is required to hide | `Review.hidden` and who, when and why; the summary is rebuilt; audit row | A hidden review leaves the shop, the rating and the summary |
| Forgot password (D-195) | Anyone | Same answer for every email; at most 3 requests an hour per account | `PasswordReset` (hash only, 60 minutes) and an `EmailOutbox` row | A page saying the email is recorded, not delivered |
| Reset password (D-195) | Anyone with the link | Token valid, unused, not expired; password follows the sign-up rules | New password; token used; older links cancelled; a "password changed" email recorded | Log in with the new password |
| Read the Outbox (D-195) | `outbox.view` (Owner, Manager) | One-time links are returned only with `outbox.secrets` (Owner) | Nothing | The emails; the link is hidden for other roles |
| Stock downloads (D-196) | `stock.view` | The store the admin is working in; cells that start with = + - @ are defused | Nothing | CSV of today's batches, or of stock changes in the last 30 days |
