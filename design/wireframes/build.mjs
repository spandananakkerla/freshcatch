// Builds design/wireframes/index.html: low-fidelity, greyscale wireframes of every screen.
// Run: node design/wireframes/build.mjs   (no dependencies)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));

// ---------- tiny building blocks ----------
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const box = (label, { h = 40, cls = "", style = "" } = {}) => `<div class="b ${cls}" style="min-height:${h}px;${style}">${esc(label)}</div>`;
const row = (...c) => `<div class="r">${c.join("")}</div>`;
const col = (...c) => `<div class="c">${c.join("")}</div>`;
const grow = (n, html) => `<div style="flex:${n};min-width:0">${html}</div>`;
const note = (n) => `<i class="n">${n}</i>`;
const txt = (t, cls = "") => `<p class="t ${cls}">${esc(t)}</p>`;
const btn = (t, cls = "") => `<span class="btn ${cls}">${esc(t)}</span>`;
const input = (t) => `<div class="in">${esc(t)}</div>`;
const list = (items) => `<ul class="l">${items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>`;

const header = (user = "Priya") => row(
  box("FreshCatch logo", { h: 34, cls: "logo" }), box("Location pill: FreshCatch - Hyderabad", { h: 34 }),
  grow(1, box("Search products", { h: 34 })), box("Products  FAQ", { h: 34 }), box("Cart (2)", { h: 34 }), box(user ? `${user} v` : "Log in  Sign up", { h: 34, cls: "acc" }),
);
const footer = () => box("Footer: links (Products, FAQ, Privacy, Accessibility), demo-project note", { h: 40, cls: "foot" });
const adminShell = (active, body) => `<div class="r adm"><div class="side">${box("Admin portal", { h: 28 })}${box("Store switcher (assigned stores)", { h: 34 })}${["Dashboard", "Orders", "Daily stock", "Products", "Slots and settings *", "Butcher station *", "Tickets *", "FAQ editor *", "Appearance *"].map((x) => box(x, { h: 28, cls: x.startsWith(active) ? "on" : "" })).join("")}</div><div style="flex:1;min-width:0">${body}</div></div>`;

const screens = [];
const add = (id, group, title, route, who, status, wire, notes, data) => screens.push({ id, group, title, route, who, status, wire, notes, data });

// ---------- CUSTOMER ----------
add("c1", "Customer", "Location prompt", "any page, first visit", "everyone", "built",
  col(header(null), box("Page content behind (dimmed)", { h: 70, cls: "dim" }),
    `<div class="modal">${txt("Where should we deliver?", "h")}${txt("Stock, slots and prices depend on your area.")}${btn("Use my location", "pri")}${txt("or")}${row(grow(1, input("City or 6-digit pincode")), btn("Check"))}${txt("Nothing stored except your choice (kept on this device).", "s")}</div>`),
  ["Opens on the first visit; cannot be dismissed until a location is set.", "Two ways only: browser location, or city / pincode. No store list.", "Choice is remembered in a cookie for a year."],
  ["DarkStore (nearest store by distance)"]);

add("c2", "Customer", "Home", "/", "everyone", "built",
  col(header(), row(grow(3, col(txt("Fresh. Cut to order.", "s"), txt("Fresh fish, chicken and mutton, delivered today", "h"), row(btn("See today's board", "pri"), btn("How it works")))), grow(2, `<div class="panel">${txt("Delivery slots", "h2")}${box("8-10 AM  10 places", { h: 26 })}${box("10-12  10 places", { h: 26 })}${box("12-2 PM  10 places", { h: 26 })}${txt("After the last slot: shows tomorrow's slots", "s")}</div>`)),
    txt("Today's catch board", "h2"), box("Row: icon | product | landed time + origin | freshness bar | from Rs/kg | stock state | View >", { h: 34 }), box("Row ...", { h: 34 }), box("Row ...", { h: 34 }),
    txt("Shop by category (Chicken, Mutton, Fish, Prawns)", "h2"), row(box("Chicken", { h: 60 }), box("Mutton", { h: 60 }), box("Fish", { h: 60 }), box("Prawns", { h: 60 })), box("What are we cooking today? Biryani | Curry | Grill | High-protein", { h: 44 }), footer()),
  ["Board rows come from the batches in stock at the chosen store.", "Hero slot panel switches to tomorrow when today's slots are over."],
  ["DarkStore", "Batch", "Product", "SlotTemplate, SlotInstance"]);

add("c3", "Customer", "Products with search and filters", "/products", "everyone", "built",
  col(header(), txt("Products", "h"), row(grow(1, col(box("Filters: Category", { h: 50 }), box("Occasion", { h: 40 }), box("Cut", { h: 40 }), box("Max price", { h: 40 }), box("In stock only", { h: 30 }), btn("Apply"))), grow(3, col(row(box("Sort: Landed / Price low / Price high", { h: 34 }), box("12 results", { h: 34 })), row(box("Product card: icon, name, from Rs/kg, stock badge", { h: 100 }), box("Card", { h: 100 }), box("Card", { h: 100 })), row(box("Card", { h: 100 }), box("Card", { h: 100 }), box("Card", { h: 100 }))))), footer()),
  ["Header search sends the term here as ?q=.", "Empty result shows a clear message and a way to reset filters."],
  ["Product, ProductCut, ProductTag", "Batch (stock state)"]);

add("c4", "Customer", "Product page", "/products/[slug]", "everyone", "built",
  col(header(), txt("Home > Products > Rohu", "s"), row(grow(1, box("Large product icon / photo", { h: 200 })), grow(1, col(txt("Rohu", "h"), txt("Description", ""), box("Cut:  ( ) Whole  ( ) Curry cut  ( ) Boneless", { h: 36 }), box("Weight:  [250 g] [500 g] [1 kg]", { h: 36 }), box("Pack count  - 1 +", { h: 36 }), box("[ ] Clean and scale (+ Rs 30)  - fish only", { h: 36 }), txt("Live price: Rs 120  (net, fixed once you order)", "h2"), btn("Add to cart", "pri"), txt("Stock: In stock  - landed 6:10 AM, Kolkata", "s")))), box("Weight guide: about N pieces, serves 2-3 (500 g)", { h: 44 }), footer()),
  ["Price updates live from cut and weight; gross to pull from stock is worked out from the cut's yield.", "Logged-out users are sent to log in, then back to this page."],
  ["Product, ProductCut", "Batch", "CartItem (on add)"]);

add("c5", "Customer", "Cart", "/cart", "customer", "built",
  col(header(), txt("Your cart", "h"), row(grow(2, col(box("Line: icon | Rohu, Whole, 1 kg | - qty + | [x] clean and scale | Rs | remove", { h: 70 }), box("Line ...", { h: 70 }), box("Warning area: sold out / not enough / below minimum order", { h: 40, cls: "warn" }))), grow(1, `<div class="panel">${txt("Summary", "h2")}${box("Items", { h: 24 })}${box("Clean and scale", { h: 24 })}${box("Delivery", { h: 24 })}${box("Total", { h: 28 })}${btn("Proceed to checkout", "pri")}</div>`)), footer()),
  ["Saved per user in the database; stays after logout.", "Checkout is blocked while a line has a problem or the total is under the store minimum."],
  ["Cart, CartItem", "ProductCut", "Batch (availability)", "DarkStore (fee, minimum)"]);

add("c6", "Customer", "Checkout", "/checkout", "customer", "built",
  col(header(), txt("Checkout", "h"), row(grow(2, col(
    `<div class="panel">${txt("1. Delivery address", "h2")}${box("(o) Home - saved address", { h: 30 })}${box("( ) Use a new address  [ Use my location ]  line1, area, city, pincode", { h: 40 })}</div>`,
    `<div class="panel">${txt("2. Delivery day and slot", "h2")}${box("Notice: Today's slots are over. Choose tomorrow.", { h: 28, cls: "warn" })}${row(box("Today (off)", { h: 30, cls: "off" }), box("(o) Tomorrow, Tue 15 Dec", { h: 30 }))}${row(box("8-10  10 left", { h: 30 }), box("10-12", { h: 30 }), box("12-2", { h: 30 }), box("2-4", { h: 30 }), box("4-6", { h: 30 }))}</div>`,
    `<div class="panel">${txt("3. Payment (test)", "h2")}${box("Card | Wallet | Netbanking | Cash on delivery", { h: 30 })}${box("Card fields / wallet list / bank list", { h: 60 })}</div>`)),
    grow(1, `<div class="panel">${txt("Order summary", "h2")}${box("Items, cleaning, delivery, total", { h: 90 })}${btn("Pay Rs 469 (test)", "pri")}</div>`)), footer()),
  ["Today is offered only while a slot is still open; tomorrow orders are packed from tomorrow's catch and help plan stock.", "Declined payment reserves nothing. Double click creates one order."],
  ["Address", "SlotTemplate, SlotInstance", "Order, OrderItem, Payment, OrderEvent", "Batch, StockMovement"]);

add("c7", "Customer", "Orders", "/orders", "customer", "built",
  col(header(), txt("Your orders", "h"), box("Order card: #id, date, store, items | status pill (or Scheduled, tomorrow) | total | View details >", { h: 70 }), box("Order card ...", { h: 70 }), footer()),
  ["Refreshes itself while an order is moving (demo)."],
  ["Order, OrderItem, DarkStore"]);

add("c8", "Customer", "Order detail", "/orders/[id]", "owner only", "built",
  col(header(), txt("Order #12", "h"), row(grow(2, col(`<div class="panel">${txt("Status: Out for delivery", "h2")}${box("Timeline: Placed > Confirmed > Packing > Packed > Out for delivery > Delivered (time + note each)", { h: 90 })}</div>`, box("Items table: item, cut, weight, packs, price (cleaning shown)", { h: 100 }))), grow(1, col(`<div class="panel">${txt("Summary + payment", "h2")}${box("Items / cleaning / delivery / total", { h: 70 })}</div>`, `<div class="panel">${txt("Delivery", "h2")}${box("Tomorrow, 15 Dec, 8-10 AM + address", { h: 50 })}</div>`))), footer()),
  ["Someone else's order id shows a not-found page.", "Planned: Order again, printable invoice, packed weights and credit."],
  ["Order, OrderItem, OrderEvent, Payment, Address, SlotInstance"]);

add("c9", "Customer", "Account menu, Account and Support tickets", "header menu, /account, /support", "customer", "built",
  row(grow(1, col(box("Header (right side)", { h: 24 }), `<div class="panel">${txt("Priya v", "h2")}${box("Priya Rao / email", { h: 30 })}${box("Account", { h: 26 })}${box("Orders", { h: 26 })}${box("Support tickets", { h: 26 })}${box("Admin portal (admins only)", { h: 26 })}${box("Log out", { h: 26 })}</div>`)),
    grow(1, col(txt("/account", "s"), box("Details: name, email, phone, member since, orders", { h: 90 }), box("Saved addresses", { h: 70 }))),
    grow(1, col(txt("/support", "s"), box("Ticket cards: #id summary | status | order link  (empty: No tickets)", { h: 100 })))),
  ["Menu closes on Esc, outside click and navigation; icon only on phones.", "Editing details and ticket replies come with Jinn."],
  ["User", "Address", "SupportTicket"]);

add("c10", "Customer", "Log in and Sign up", "/login, /signup", "logged out", "built",
  row(grow(1, col(txt("Log in", "h"), input("Email"), input("Password"), btn("Log in", "pri"), txt("New here? Create an account", "s"))), grow(1, col(txt("Create your account", "h"), input("Name"), input("Email"), input("Password (10+ characters)"), btn("Sign up", "pri")))),
  ["Returns to the page you came from (?next), otherwise the home page.", "Passwords hashed; rate limited."],
  ["User"]);

add("c11", "Customer", "Jinn support chat (planned)", "floating widget, every page", "everyone (orders need login)", "planned",
  col(header(), box("Page content", { h: 120, cls: "dim" }), `<div class="chat">${txt("Jinn - FreshCatch assistant", "h2")}${box("Bot: Hi, I can help with orders, stock and FAQs.", { h: 36 })}${box("You: Where is my order?", { h: 30, cls: "me" })}${box("Bot: answer + order card + source link (FAQ #12)", { h: 40 })}${box("Suggestions: Track order | Report a problem | Stock today", { h: 28 })}${row(grow(1, input("Type a message")), btn("Send"))}${txt("Out of scope? creates a support ticket", "s")}</div>`),
  ["Guardrailed: answers only from FAQs, the user's own orders and live stock; cites sources.", "Creates a ticket when it cannot help or the user reports a problem."],
  ["ChatSession, ChatMessage", "FaqItem", "SupportTicket, TicketMessage"]);

// ---------- ADMIN ----------
add("a1", "Admin", "Dashboard", "/admin", "admin", "built",
  adminShell("Dashboard", col(txt("Dashboard - FreshCatch Hyderabad", "h"), row(box("Orders today", { h: 56 }), box("Still to deliver", { h: 56 }), box("Sales today", { h: 56 }), box("Booked for tomorrow", { h: 56 })), box("Warnings: N orders need attention | No stock entered today for: ...", { h: 40, cls: "warn" }), row(box("Today's orders by status", { h: 110 }), box("Slot bookings today (bars x / capacity)", { h: 110 })), box("Running low: product, kg free", { h: 60 }))),
  ["Everything is for the store chosen in the sidebar switcher.", "Warnings link straight to Orders and Daily stock."],
  ["Order, SlotInstance, Batch"]);

add("a2", "Admin", "Orders", "/admin/orders", "admin (assigned store)", "built",
  adminShell("Orders", col(txt("Orders", "h"), row(box("Day: Today | Tomorrow | All", { h: 30 })), row(box("Status: Any | Placed | Confirmed | Packing | Packed | Out | Delivered | Cancelled", { h: 30 })), box("Table: Order # | Customer | Delivery | Packs | Total | Status (waiting for stock / needs attention)", { h: 150 }))),
  ["An admin can only see orders of stores assigned to them."],
  ["Order, User, SlotInstance, StoreAssignment"]);

add("a3", "Admin", "Order detail and actions", "/admin/orders/[id]", "admin (assigned store)", "built",
  adminShell("Orders", col(txt("Order #12", "h"), row(grow(2, col(`<div class="panel">${txt("Status: Packing", "h2")}${row(btn("Mark as packed", "pri"), btn("Cancel order"))}${box("Cancel: reason field + Confirm cancel", { h: 30, cls: "dim" })}${box("History: every step with time, note and who did it", { h: 80 })}</div>`, box("Items to pack: product, cut, net weight, packs, clean-and-scale flag", { h: 100 }))), grow(1, col(box("Customer: name, email, phone, address", { h: 70 }), box("Delivery: day + slot", { h: 40 }), box("Money + payment state", { h: 70 })))))),
  ["One step at a time. Cancel needs a reason; it returns stock and the slot place and refunds a paid test payment.", "Scheduled orders cannot be packed until that day's stock exists."],
  ["Order, OrderEvent, StockMovement, Batch, SlotInstance, Payment, AuditLog"]);

add("a4", "Admin", "Daily stock", "/admin/stock", "admin (assigned store)", "built",
  adminShell("Daily stock", col(txt("Daily stock", "h"), box("Planning: already ordered for tomorrow - Rohu 2.7 kg (usual 20 kg, so about 22.7 kg)", { h: 50, cls: "warn" }), `<div class="panel">${txt("Rohu", "h2")}${box("free 12 kg | promised 0 | on hand 12 kg | needed for later 2.7 kg", { h: 28 })}${box("Batch table: # | landed | origin | received | on hand | promised | Write off / Correct count", { h: 70 })}${row(input("Add kg"), input("Origin (optional)"), btn("Add stock", "pri"))}</div>`, box("Next product section ...", { h: 80 }))),
  ["Stock is entered in kg of gross weight; fresh stock expires at the end of the day.", "Cannot write off or lower below what is promised to orders."],
  ["Batch, StockMovement, Product, DarkStore (daily target)"]);

add("a5", "Admin", "Products", "/admin/products", "admin", "built",
  adminShell("Products", col(txt("Products", "h"), btn("Add a product", "pri"), box("Table: Product + address | Category | Cuts and price per kg | Shown / Hidden | Edit >", { h: 170 }))),
  ["The catalogue is shared by all stores. Products are hidden, never deleted."],
  ["Product, ProductCut, ProductTag"]);

add("a6", "Admin", "Add or edit product", "/admin/products/new, /[id]", "admin", "built",
  adminShell("Products", col(txt("Edit Rohu", "h"), `<div class="panel">${txt("Details", "h2")}${input("Name")}${input("Web address (locked when editing)")}${input("Category")}${box("Description", { h: 50 })}${box("Good for: [ ] Biryani [ ] Curry [ ] Grill [ ] High-protein", { h: 28 })}${box("[x] Show in the shop", { h: 24 })}</div>`, `<div class="panel">${txt("Cuts and prices", "h2")}${box("[x] Whole | Rs/kg | Yield % | Serves from | to", { h: 30 })}${box("[x] Boneless (must cost more) | ...", { h: 30 })}${box("[ ] Curry cut (switched off) ...", { h: 30, cls: "off" })}</div>`, row(btn("Save changes", "pri"), btn("Cancel")))),
  ["Boneless must cost more than the other cuts; yield 20-100 %; price Rs 50-5,000 per kg.", "A cut is switched off, never deleted, so past orders keep their price."],
  ["Product, ProductCut, ProductTag, AuditLog"]);

add("a7", "Admin", "Slots and settings (planned)", "/admin/slots", "admin", "planned",
  adminShell("Slots", col(txt("Slots and settings", "h"), box("Per-store: delivery fee, minimum order, hours, service radius", { h: 60 }), box("Slot table: 8-10 | cut-off | capacity (default 10) | booked today", { h: 100 }), box("Global defaults: capacity, demo cut-off, chat limits", { h: 60 }))),
  ["Capacity: per slot overrides store, store overrides global, then 10."],
  ["SlotTemplate, SlotInstance, DarkStore, AppSetting"]);

add("a8", "Admin", "Butcher station (planned)", "/admin/butcher", "admin", "planned",
  adminShell("Butcher", col(txt("Butcher station", "h"), box("Queue of confirmed orders sorted by slot", { h: 40 }), `<div class="panel">${txt("Order #12 - 8-10 AM", "h2")}${box("Line: Rohu, whole, 500 g net | pull 770 g gross from batch #4 | actual gross [ ] | packed net [ ]  [Report a problem]", { h: 50 })}${box("Band: within / under (credit) / over", { h: 26 })}${btn("Mark packed", "pri")}</div>`)),
  ["Records the real weights; under-packing creates a credit; a problem flags the order and opens a ticket."],
  ["Order, OrderItem, Batch, StockMovement, Credit, SupportTicket"]);

add("a9", "Admin", "Tickets and FAQ editor (planned)", "/admin/tickets, /admin/faq", "admin", "planned",
  adminShell("Tickets", row(grow(1, col(txt("Tickets", "h"), box("Filter: status, priority", { h: 28 }), box("Ticket list", { h: 130 }))), grow(1, col(txt("Ticket #4", "h"), box("Conversation (customer, Jinn, staff)", { h: 100 }), input("Reply"), btn("Send"))), grow(1, col(txt("FAQ editor", "h"), box("Add / edit question, answer, category, order", { h: 130 }))))),
  ["Unanswered Jinn questions arrive as tickets and can be turned into FAQ entries."],
  ["SupportTicket, TicketMessage, FaqItem"]);

add("a10", "Admin", "Appearance (planned)", "/admin/appearance", "admin", "planned",
  adminShell("Appearance", col(txt("Appearance", "h"), row(box("Forest Ledger preview", { h: 90 }), box("Chalkboard Night preview", { h: 90 })), box("Global theme: ( ) A  ( ) B", { h: 30 }), box("Per store override (store wins over global)", { h: 60 }), box("Contrast check 7:1 result per theme", { h: 40 }))),
  ["A theme is design tokens only; every theme must pass the contrast check."],
  ["AppSetting (theme), DarkStore.theme"]);

// ---------- MOBILE ----------
const phone = (inner) => `<div class="phone">${inner}</div>`;
add("m1", "Mobile", "Mobile: header, home, product, checkout", "390 px wide", "everyone", "built",
  row(
    phone(col(box("Logo      cart  (o) menu", { h: 34 }), box("Location pill", { h: 30 }), box("Search", { h: 30 }), box("Hero text + CTA", { h: 90, cls: "foot" }), box("Slots (2 columns)", { h: 70 }), box("Board rows (compact)", { h: 100 }))),
    phone(col(box("Header", { h: 34 }), box("Icon / photo", { h: 100 }), txt("Rohu", "h2"), box("Cut chips", { h: 30 }), box("Weight chips", { h: 30 }), box("Price + Add to cart (full width)", { h: 50 }))),
    phone(col(box("Header", { h: 34 }), box("1. Address", { h: 60 }), box("2. Day + slots", { h: 80 }), box("3. Payment", { h: 70 }), box("Summary + Pay button", { h: 60 })))),
  ["One column everywhere; header wraps into logo + actions, then location, then search.", "Account menu shows the icon only; the dropdown opens under it."],
  ["Same data as desktop"]);

// ---------- page ----------
const groups = ["Customer", "Admin", "Mobile"];
const css = `
*{box-sizing:border-box}body{margin:0;font:15px/1.45 system-ui,Segoe UI,Arial,sans-serif;background:#f1f1ef;color:#222}
header.top{padding:22px 28px;background:#222;color:#fff}header.top h1{margin:0 0 4px;font-size:26px}header.top p{margin:0;opacity:.8;max-width:900px}
nav.toc{position:sticky;top:0;z-index:3;background:#fff;border-bottom:1px solid #ccc;padding:10px 28px;display:flex;flex-wrap:wrap;gap:6px 14px;font-size:13px}nav.toc a{color:#222}nav.toc b{margin-right:4px}
main{padding:10px 28px 60px;max-width:1240px;margin:0 auto}h2.grp{margin:34px 0 4px;font-size:22px;border-bottom:3px solid #222;padding-bottom:4px}
section.scr{background:#fff;border:1px solid #bbb;border-radius:10px;margin:18px 0;padding:16px 18px}section.scr>h3{margin:0;font-size:19px}section.scr .meta{color:#555;font-size:13px;margin:2px 0 12px}
.tagb{display:inline-block;font-size:11px;font-weight:700;padding:1px 8px;border-radius:99px;margin-left:8px;vertical-align:middle}.tagb.built{background:#d9ead3}.tagb.planned{background:#fce8b2}
.frame{border:2px solid #444;border-radius:8px;padding:10px;background:#fafafa;overflow:hidden}
.b{border:1.5px dashed #777;background:#ececec;border-radius:6px;padding:6px 9px;font-size:12px;color:#333;display:flex;align-items:center}
.b.on{background:#444;color:#fff;border-style:solid}.b.warn{background:#fff3cd;border-color:#b58900}.b.dim{background:#ddd;color:#888}.b.off{opacity:.45;text-decoration:line-through}.b.logo{font-weight:700}.b.foot{background:#d8d8d8}.b.acc{border-style:solid;border-color:#222}.b.me{justify-content:flex-end;background:#ddd}
.r{display:flex;gap:8px;align-items:stretch;flex-wrap:wrap}.r>.b,.r>.c,.r>.panel{flex:1 1 0;min-width:0}.c{display:flex;flex-direction:column;gap:8px;min-width:0}.c>.b{width:100%}
.panel{border:1.5px solid #777;border-radius:8px;padding:8px;background:#fff;display:flex;flex-direction:column;gap:6px}
.modal{align-self:center;margin:6px auto;width:min(420px,100%);border:2px solid #222;border-radius:10px;background:#fff;padding:14px;display:flex;flex-direction:column;gap:8px;box-shadow:0 6px 0 #bbb}
.chat{align-self:flex-end;width:min(320px,100%);border:2px solid #222;border-radius:10px;background:#fff;padding:10px;display:flex;flex-direction:column;gap:6px;margin-left:auto}
.t{margin:0;font-size:13px}.t.h{font-size:19px;font-weight:700}.t.h2{font-size:14px;font-weight:700}.t.s{font-size:11px;color:#666}
.btn{display:inline-flex;align-items:center;justify-content:center;border:1.5px solid #333;border-radius:99px;padding:5px 14px;font-size:12px;background:#fff;white-space:nowrap}.btn.pri{background:#333;color:#fff}
.in{border:1.5px solid #888;border-radius:6px;background:#fff;padding:6px 9px;font-size:12px;color:#888}
.adm{flex-wrap:nowrap}.adm .side{width:150px;display:flex;flex-direction:column;gap:5px;background:#e2e2e2;padding:6px;border-radius:6px}.adm .side .b{background:#f4f4f4}.adm .side .b.on{background:#444}
.phone{width:200px;flex:0 0 200px!important;border:3px solid #333;border-radius:20px;padding:8px;background:#fafafa}
.n{display:none}
.info{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:12px}.info h4{margin:0 0 4px;font-size:13px;text-transform:uppercase;letter-spacing:.05em;color:#555}.info ul{margin:0;padding-left:18px}.info li{margin:2px 0;font-size:13.5px}
.chips{display:flex;flex-wrap:wrap;gap:6px}.chips span{background:#eee;border:1px solid #bbb;border-radius:99px;padding:1px 10px;font-size:12px}
.legend{font-size:13px;color:#444;margin:10px 0}
@media(max-width:760px){.info{grid-template-columns:1fr}main{padding:10px 12px}.adm{flex-wrap:wrap}.adm .side{width:100%}}
@media print{nav.toc{display:none}section.scr{break-inside:avoid}}`;

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>FreshCatch wireframes</title><style>${css}</style></head><body>
<header class="top"><h1>FreshCatch wireframes</h1><p>Low-fidelity layouts of every screen, in grey on purpose: they show structure, content and data, not colour or type (the visual design is in <code>design/blend/</code>, design A "Forest Ledger" is the chosen one). Dashed boxes are content blocks, solid dark pills are buttons. "Built" screens exist in the app; "planned" ones are drawn ahead of building. The tables behind each screen are in <a href="../data-model.html" style="color:#fff">data-model.html</a>.</p></header>
<nav class="toc" aria-label="Screens">${groups.map((g) => `<span><b>${g}:</b> ${screens.filter((s) => s.group === g).map((s) => `<a href="#${s.id}">${esc(s.title)}</a>`).join(" · ")}</span>`).join("")}</nav>
<main>${groups.map((g) => `<h2 class="grp">${g}${g === "Admin" ? " portal" : ""}</h2>${screens.filter((s) => s.group === g).map((s) => `
<section class="scr" id="${s.id}"><h3>${esc(s.title)}<span class="tagb ${s.status}">${s.status}</span></h3>
<p class="meta">Route <code>${esc(s.route)}</code> · who: ${esc(s.who)}</p>
<div class="frame">${s.wire}</div>
<div class="info"><div><h4>Notes</h4>${list(s.notes)}</div><div><h4>Reads and writes</h4><div class="chips">${s.data.map((d) => `<span>${esc(d)}</span>`).join("")}</div></div></div></section>`).join("")}`).join("")}
<p class="legend">* in the admin sidebar marks sections that are planned, not built yet.</p></main></body></html>`;
fs.writeFileSync(path.join(here, "index.html"), html);
console.log(`wireframes: ${screens.length} screens written to design/wireframes/index.html`);
