// Demo data for the evaluation demo: a believable past week of orders (revenue), orders delivered on the demo day before
// 2 PM, orders still in progress, orders a customer can still cancel, a full slot, reviews and two support tickets.
//
//   npx tsx prisma/seed-demo.ts <start of the expected host name> [--database <name>] [--demo-day YYYY-MM-DD] [--apply | --remove]
//
// * Without --apply or --remove it only prints what it would do and writes NOTHING.
// * It prints the host and database name and stops if the host does not start with what you typed (same guard as
//   set-admin-password.ts). `--database neondb` points at production of the same Neon project.
// * The demo day defaults to today (Asia/Kolkata). Past orders sit on the 6 days before it; "tomorrow" orders on the next day.
// * Every row it creates is tagged (payments with fakeTxnId "DEMOSEED-...", addresses "Demo Heights (fictional)", tickets
//   "(demo data)"), so running it again first removes its own rows, and --remove takes them all away. Nothing else is touched.
// * It does not change today's stock levels: past orders are written as already finished, without stock movements.
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { BANKS, WALLET_PROVIDERS } from "../src/shared/rules/payment";
import { demoStartAt, demoTimeline } from "../src/shared/rules/progress";
import { addDays, dayKey, istToday, slotStartsAt } from "../src/shared/rules/time";
import { grossForNetG, linePricePaise } from "../src/shared/rules/weights";

const args = process.argv.slice(2);
const flag = (n: string) => args.includes(n);
const opt = (n: string) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const expected = args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--database" && args[i - 1] !== "--demo-day");
const APPLY = flag("--apply");
const REMOVE = flag("--remove");

const raw = process.env.DATABASE_URL;
if (!raw) { console.error("DATABASE_URL is not set."); process.exit(1); }
const url = new URL(raw);
if (opt("--database")) url.pathname = `/${opt("--database")}`;
const host = url.hostname.split("-pooler")[0];
console.log(`Database host: ${host}`);
console.log(`Database name: ${url.pathname.slice(1)}`);
if (!expected) { console.error("Say which host you expect, for example: npx tsx prisma/seed-demo.ts ep-fragrant --database neondb"); process.exit(1); }
if (!host.startsWith(expected)) { console.error(`STOP: the host is ${host}, which does not start with "${expected}". Nothing was changed.`); process.exit(1); }

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url.toString() }) });
const TAG_TXN = "DEMOSEED-";
const TAG_ADDR = "Demo Heights (fictional)";
const TAG_TICKET = "(demo data)";
const MAIN_EMAIL = process.env.SEED_CUSTOMER_EMAIL ?? "customer@freshcatch.test";
const REVIEWER_EMAILS = ["asha.reddy", "vikram.singh", "meera.nair", "arjun.kapoor", "fatima.sheikh", "rohan.desai", "lakshmi.iyer", "imran.qureshi"].map((n) => `${n}@freshcatch.test`);

// A small repeatable random generator, so two runs make the same data.
function mulberry32(seed: number) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const rnd = mulberry32(2026);
const pick = <T,>(a: T[]): T => a[Math.floor(rnd() * a.length)];

type Status = "PLACED" | "CONFIRMED" | "PACKING" | "PACKED" | "OUT_FOR_DELIVERY" | "DELIVERED" | "CANCELLED";
const STAGES = ["CONFIRMED", "PACKING", "PACKED", "OUT_FOR_DELIVERY", "DELIVERED"] as const;

async function removeOwnRows() {
  const pays = await prisma.payment.findMany({ where: { fakeTxnId: { startsWith: TAG_TXN } }, select: { orderId: true } });
  const orderIds = [...new Set(pays.map((p) => p.orderId))];
  const items = await prisma.orderItem.findMany({ where: { orderId: { in: orderIds } }, select: { id: true } });
  const r1 = await prisma.review.deleteMany({ where: { orderItemId: { in: items.map((i) => i.id) } } });
  const r2 = await prisma.supportTicket.deleteMany({ where: { details: { contains: TAG_TICKET } } });
  const r3 = await prisma.order.deleteMany({ where: { id: { in: orderIds } } });
  const r4 = await prisma.address.deleteMany({ where: { line1: { contains: TAG_ADDR }, orders: { none: {} } } });
  await recountSlots();
  console.log(`Removed: ${r3.count} orders, ${r1.count} reviews, ${r2.count} tickets, ${r4.count} addresses.`);
}

async function recountSlots() {
  const inst = await prisma.slotInstance.findMany({ select: { id: true, bookedCount: true } });
  const counts = await prisma.order.groupBy({ by: ["slotInstanceId"], where: { status: { not: "CANCELLED" } }, _count: { _all: true } });
  const map = new Map(counts.map((c) => [c.slotInstanceId, c._count._all]));
  for (const i of inst) { const n = map.get(i.id) ?? 0; if (n !== i.bookedCount) await prisma.slotInstance.update({ where: { id: i.id }, data: { bookedCount: n } }); }
}

async function run() {
  if (REMOVE) { await removeOwnRows(); return; }

  const demoDay = opt("--demo-day") ? new Date(`${opt("--demo-day")}T00:00:00.000Z`) : istToday();
  if (Number.isNaN(demoDay.getTime())) throw new Error("--demo-day must look like 2026-12-19");
  const [stores, cuts, main, reviewers, settings] = await Promise.all([
    prisma.darkStore.findMany({ where: { active: true }, orderBy: { id: "asc" }, take: 3, include: { slotTemplates: { orderBy: { startTime: "asc" } } } }),
    prisma.productCut.findMany({ where: { active: true, product: { active: true } }, include: { product: true } }),
    prisma.user.findUnique({ where: { email: MAIN_EMAIL } }),
    prisma.user.findMany({ where: { email: { in: REVIEWER_EMAILS } }, orderBy: { id: "asc" } }),
    prisma.appSetting.findMany({ where: { key: { in: ["gst_items_percent", "gst_fees_percent", "cleaning_fee_paise", "slot_capacity_default"] } } }),
  ]);
  if (!main) throw new Error(`The demo shopper ${MAIN_EMAIL} does not exist on this database.`);
  if (stores.length < 3) throw new Error("Need at least 3 active stores.");
  if (reviewers.length < 6) throw new Error("The seeded fictional shoppers are missing (run the normal seed first).");
  const setting = (k: string, d: number) => { const v = settings.find((s) => s.key === k)?.value; return typeof v === "number" ? v : d; };
  const gstItems = setting("gst_items_percent", 0), gstFees = setting("gst_fees_percent", 18), cleaningFee = setting("cleaning_fee_paise", 3000), globalCap = setting("slot_capacity_default", 10);
  const [hyd, s2, s3] = stores;
  const byCat = (c: string) => cuts.filter((x) => x.product.category === c);
  const cutOf = (slug: string, cut: string) => { const c = cuts.find((x) => x.product.slug === slug && x.cut === cut) ?? cuts.find((x) => x.product.slug === slug); if (!c) throw new Error(`Product ${slug} not found`); return c; };

  console.log(`Demo day: ${dayKey(demoDay)}  Stores: ${stores.map((s) => s.name).join(", ")}`);
  if (!APPLY) console.log("DRY RUN: nothing will be written. Add --apply to write.");

  const plan: Array<() => Promise<void>> = [];
  let orderCount = 0;
  const touched = new Set<number>();
  const addrCache = new Map<string, number>();
  let flat = 100;

  async function addressFor(userId: number, store: (typeof stores)[number]) {
    const key = `${userId}-${store.id}`;
    if (addrCache.has(key)) return addrCache.get(key)!;
    const found = await prisma.address.findFirst({ where: { userId, city: store.city }, orderBy: { id: "asc" } }); // an address the shopper already has in this city is reused
    const a = found ?? (await prisma.address.create({ data: { userId, label: "Home", line1: `Flat ${flat++}, ${TAG_ADDR}`, area: null, city: store.city, pincode: "500001", lat: store.lat, lng: store.lng, phone: `90000${String(userId).padStart(5, "0")}`, isDefault: false } }));
    addrCache.set(key, a.id);
    return a.id;
  }

  type Line = { cut: (typeof cuts)[number]; netG: number; qty: number; cleaning?: boolean };
  interface Spec { user: { id: number }; store: (typeof stores)[number]; day: Date; slot: number; status: Status; lines: Line[]; pay: "CARD" | "WALLET" | "NETBANKING" | "COD"; createdAt?: Date; reason?: string; scheduled?: boolean; addressId?: number }

  function order(spec: Spec) {
    orderCount++;
    plan.push(async () => {
      const tpl = spec.store.slotTemplates[spec.slot];
      const slotStart = slotStartsAt(spec.day, tpl.startTime);
      const dayStart = slotStartsAt(spec.day, "06:00");
      const createdAt = spec.createdAt ?? (spec.scheduled ? new Date(slotStartsAt(addDays(spec.day, -1), "09:00").getTime() + Math.floor(rnd() * 240) * 60_000) /* placed the day before, 9 AM to 1 PM */ : new Date(Math.max(dayStart.getTime(), slotStart.getTime() - (3 + Math.floor(rnd() * 3)) * 3600_000)));
      const inst = await prisma.slotInstance.upsert({ where: { templateId_date: { templateId: tpl.id, date: spec.day } }, create: { templateId: tpl.id, date: spec.day, capacity: tpl.capacity ?? spec.store.slotCapacity ?? globalCap }, update: {} });
      touched.add(inst.id);
      const weight = spec.lines.reduce((s, l) => s + linePricePaise(l.cut.pricePerKgPaise, l.netG) * l.qty, 0);
      const cleaning = spec.lines.reduce((s, l) => s + (l.cleaning ? cleaningFee * l.qty : 0), 0);
      const subtotal = weight + cleaning, total = subtotal + spec.store.deliveryFeePaise;
      const done = spec.status === "DELIVERED";
      const o = await prisma.order.create({
        data: {
          userId: spec.user.id, darkStoreId: spec.store.id, addressId: spec.addressId ?? (await addressFor(spec.user.id, spec.store)), slotInstanceId: inst.id,
          status: spec.status, subtotalPaise: subtotal, deliveryFeePaise: spec.store.deliveryFeePaise, totalPaise: total, gstItemsPercent: gstItems, gstFeesPercent: gstFees,
          paymentMethod: spec.pay, needsAttention: false, stockPending: !!spec.scheduled, isDemo: false, createdAt,
        },
      });
      for (const l of spec.lines) for (let i = 0; i < l.qty; i++) {
        await prisma.orderItem.create({ data: { orderId: o.id, productCutId: l.cut.id, productName: l.cut.product.name, cutName: l.cut.cut === "CURRY_CUT" ? "Curry cut" : l.cut.cut === "BONELESS" ? "Boneless" : "Whole", pricePerKgPaise: l.cut.pricePerKgPaise, yieldPercent: l.cut.yieldPercent, orderedNetG: l.netG, reservedGrossG: grossForNetG(l.netG, l.cut.yieldPercent), actualGrossG: done ? grossForNetG(l.netG, l.cut.yieldPercent) : null, packedNetG: done ? l.netG : null, linePaise: linePricePaise(l.cut.pricePerKgPaise, l.netG), cleaningFeePaise: l.cleaning ? cleaningFee : 0 } });
      }
      const provider = spec.pay === "WALLET" ? pick([...WALLET_PROVIDERS]) : spec.pay === "NETBANKING" ? pick([...BANKS]) : spec.pay === "CARD" ? "CARD" : null;
      const payStatus = spec.pay === "COD" ? (done ? "COLLECTED" : "PENDING") : spec.status === "CANCELLED" ? "REFUNDED" : "SUCCESS";
      await prisma.payment.create({ data: { orderId: o.id, method: spec.pay, provider, status: payStatus, last4: spec.pay === "CARD" ? "1111" : null, fakeTxnId: `${TAG_TXN}${o.id}`, amountPaise: total, createdAt } });
      await prisma.orderEvent.create({ data: { orderId: o.id, status: "PLACED", source: "SYSTEM", note: `${spec.scheduled ? "Scheduled for tomorrow. " : ""}${spec.pay === "COD" ? "Order placed. Pay on delivery." : "Order placed. Payment received."}`, at: createdAt } });
      if (spec.status === "CANCELLED") {
        await prisma.orderEvent.create({ data: { orderId: o.id, status: "CANCELLED", source: "SYSTEM", byUserId: spec.user.id, note: `Cancelled by you: ${spec.reason ?? "Changed my mind"}`, at: new Date(createdAt.getTime() + 25 * 60_000) } });
      } else if (spec.status !== "PLACED") {
        const line = demoTimeline(demoStartAt(createdAt, dayStart), slotStart);
        for (const st of line) {
          await prisma.orderEvent.create({ data: { orderId: o.id, status: st.status, source: "DEMO_SIM", note: st.note, at: st.at } });
          if (st.status === spec.status) break;
        }
      }
    });
  }

  // ---- Shoppers and baskets ----
  const shoppers = reviewers;
  const L = (slug: string, cut: string, netG: number, qty = 1, cleaning = false): Line => ({ cut: cutOf(slug, cut), netG, qty, cleaning });
  const randomLines = (): Line[] => {
    const n = 1 + Math.floor(rnd() * 3);
    return Array.from({ length: n }, () => { const c = pick([...byCat("FISH"), ...byCat("CHICKEN"), ...byCat("MUTTON"), ...byCat("PRAWNS"), ...byCat("CHICKEN"), ...byCat("MUTTON")]); return { cut: c, netG: pick([250, 500, 500, 1000]), qty: pick([1, 1, 1, 2]), cleaning: c.product.category === "FISH" && rnd() < 0.3 }; });
  };
  const pays = ["CARD", "WALLET", "NETBANKING", "COD", "CARD", "WALLET"] as const;

  // ---- Past six days: delivered orders (revenue) and a couple of cancelled ones ----
  const perDay = [5, 6, 4, 7, 6, 8];
  for (let d = 6; d >= 1; d--) {
    const day = addDays(demoDay, -d);
    const n = perDay[6 - d];
    for (let k = 0; k < n; k++) {
      const store = [hyd, hyd, s2, s3, hyd, s2][k % 6];
      const user = store === hyd && k % 3 === 0 ? main : shoppers[(d * 3 + k) % shoppers.length];
      const cancelled = (d === 5 || d === 2) && k === 1;
      order({ user, store, day, slot: Math.floor(rnd() * 5), status: cancelled ? "CANCELLED" : "DELIVERED", lines: randomLines(), pay: pays[(d + k) % pays.length], reason: cancelled ? (d === 5 ? "Delivery time does not suit" : "Wrong address") : undefined });
    }
  }

  // ---- The demo day: delivered before 2 PM, then in progress ----
  order({ user: main, store: hyd, day: demoDay, slot: 0, status: "DELIVERED", lines: [L("rohu-fish", "WHOLE", 1000, 1, true), L("broiler-chicken", "CURRY_CUT", 500)], pay: "CARD" });
  order({ user: main, store: hyd, day: demoDay, slot: 1, status: "DELIVERED", lines: [L("pomfret-fish", "WHOLE", 500, 2, true)], pay: "WALLET" });
  order({ user: shoppers[0], store: hyd, day: demoDay, slot: 0, status: "DELIVERED", lines: [L("goat-mutton", "CURRY_CUT", 1000)], pay: "NETBANKING" });
  order({ user: shoppers[1], store: hyd, day: demoDay, slot: 1, status: "DELIVERED", lines: [L("chicken-breast", "BONELESS", 500, 2)], pay: "COD" });
  order({ user: shoppers[2], store: hyd, day: demoDay, slot: 2, status: "DELIVERED", lines: [L("tiger-prawns", "WHOLE", 500), L("seer-fish", "WHOLE", 500, 1, true)], pay: "CARD" });
  order({ user: shoppers[3], store: s2, day: demoDay, slot: 0, status: "DELIVERED", lines: randomLines(), pay: "WALLET" });
  order({ user: shoppers[4], store: s3, day: demoDay, slot: 1, status: "DELIVERED", lines: randomLines(), pay: "CARD" });
  order({ user: main, store: hyd, day: demoDay, slot: 3, status: "PACKING", lines: [L("country-chicken", "BONELESS", 500, 2)], pay: "CARD" });
  order({ user: shoppers[5], store: hyd, day: demoDay, slot: 3, status: "OUT_FOR_DELIVERY", lines: [L("mutton-keema", "WHOLE", 500)], pay: "WALLET" });
  order({ user: shoppers[0], store: hyd, day: demoDay, slot: 4, status: "CONFIRMED", lines: [L("hilsa-fish", "WHOLE", 1000)], pay: "CARD" });

  // ---- Tomorrow: orders the customer can still cancel, and one slot that is full (10 of 10) ----
  const tomorrow = addDays(demoDay, 1);
  order({ user: main, store: hyd, day: tomorrow, slot: 2, status: "PLACED", lines: [L("goat-mutton", "CURRY_CUT", 1000)], pay: "CARD", scheduled: true });
  order({ user: main, store: hyd, day: tomorrow, slot: 3, status: "CONFIRMED", lines: [L("small-prawns", "WHOLE", 500, 1, true), L("country-chicken", "CURRY_CUT", 500)], pay: "WALLET", scheduled: true });
  for (let k = 0; k < 10; k++) order({ user: shoppers[k % 6], store: hyd, day: tomorrow, slot: 1, status: k % 2 ? "CONFIRMED" : "PLACED", lines: [L("chicken-drumsticks", "CURRY_CUT", 500, 1 + (k % 2))], pay: pays[k % pays.length], scheduled: true });

  console.log(`Orders to create: ${orderCount} (${APPLY ? "writing" : "dry run"}).`);
  if (!APPLY) { await prisma.$disconnect(); return; }

  await removeOwnRows(); // start from a clean slate so a second run does not double anything
  for (const step of plan) await step();
  await recountSlots();

  // ---- Reviews: the demo shopper has reviewed one delivered fish; the others stay open so a review can be written live ----
  const rohu = await prisma.orderItem.findFirst({ where: { order: { userId: main.id, status: "DELIVERED" }, productName: { contains: "Rohu" } }, orderBy: { id: "desc" } });
  const rohuProduct = await prisma.product.findUnique({ where: { slug: "rohu-fish" } });
  if (rohu && rohuProduct && !(await prisma.review.findUnique({ where: { userId_productId: { userId: main.id, productId: rohuProduct.id } } }))) {
    await prisma.review.create({ data: { userId: main.id, productId: rohuProduct.id, orderItemId: rohu.id, rating: 4, text: "Fresh and cleaned neatly. Delivered inside the slot.", createdAt: slotStartsAt(demoDay, "12:30"), updatedAt: slotStartsAt(demoDay, "12:30") } });
  }

  // ---- Support tickets through their whole life, with conversations (D-164): Open, In progress, Resolved and Closed ----
  type Msg = ["USER" | "AGENT_BOT" | "STAFF", string, number, number]; // author, text, days before the demo day, hour
  interface TicketSpec { who: { id: number }; withOrder?: boolean; category: "ORDER_ISSUE" | "QUALITY" | "MISSING_OR_SHORT_ITEM" | "DELIVERY" | "PAYMENT" | "WEBSITE_PROBLEM" | "UNANSWERED_QUESTION" | "OTHER"; priority: "LOW" | "NORMAL" | "HIGH"; status: "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED"; source: "AGENT" | "AGENT_FALLBACK" | "USER"; summary: string; msgs: Msg[] }
  const BOT = "I have passed this to our support team. They will review it and reply here. You can add more details below at any time.";
  const specs: TicketSpec[] = [
    { who: main, category: "ORDER_ISSUE", priority: "NORMAL", status: "CLOSED", source: "USER", summary: "My invoice shows an old address", msgs: [["USER", "The invoice for my last order shows my old flat number. Can you correct it?", 6, 10], ["STAFF", "Thank you for telling us. We have updated the address on your account. New invoices will show it correctly.", 6, 14], ["USER", "Thanks, that is fixed now.", 5, 9], ["STAFF", "Glad to hear it. We are closing this ticket. Write to us any time you need help.", 5, 11]] },
    { who: main, withOrder: true, category: "QUALITY", priority: "HIGH", status: "RESOLVED", source: "AGENT", summary: "Curry cut pieces were uneven", msgs: [["USER", "Some curry cut pieces were much larger than the others.", 4, 13], ["AGENT_BOT", BOT, 4, 13], ["STAFF", "We are sorry about that. We have shared your photo with the butcher team and added a note to your account so your next cut is checked twice.", 3, 10], ["STAFF", "We have also added a Rs 50 credit to your next order. Marking this as resolved. Reply here if it happens again.", 3, 10]] },
    { who: main, withOrder: true, category: "MISSING_OR_SHORT_ITEM", priority: "NORMAL", status: "IN_PROGRESS", source: "USER", summary: "One pack was missing from my order", msgs: [["USER", "My order had 3 packs but only 2 arrived. The boneless chicken pack is missing.", 1, 17], ["STAFF", "Thank you for letting us know. We are checking the packing record for your order and will reply here by this evening.", 1, 18]] },
    { who: main, category: "UNANSWERED_QUESTION", priority: "NORMAL", status: "OPEN", source: "AGENT", summary: "Asked about a bulk order for a function", msgs: [["USER", "Can 20 kg of chicken be delivered for a family function next week?", 0, 9], ["AGENT_BOT", BOT, 0, 9]] },
    { who: main, category: "DELIVERY", priority: "NORMAL", status: "OPEN", source: "AGENT_FALLBACK", summary: "Delivery was late", msgs: [["USER", "My delivery came 40 minutes after the slot ended.", 0, 8], ["AGENT_BOT", BOT, 0, 8], ["USER", "Any update on this?", 0, 12]] },
    { who: shoppers[0], category: "PAYMENT", priority: "NORMAL", status: "RESOLVED", source: "USER", summary: "Payment shown twice on my card", msgs: [["USER", "My card shows two charges for one order.", 5, 11], ["STAFF", "We checked and only one payment was taken. The second line is a temporary bank hold that disappears in 2 to 3 days.", 4, 15], ["USER", "Understood, thank you.", 4, 16], ["STAFF", "You are welcome. Marking this as resolved.", 4, 16]] },
    { who: shoppers[1], withOrder: true, category: "QUALITY", priority: "HIGH", status: "IN_PROGRESS", source: "AGENT", summary: "The fish smelled bad", msgs: [["USER", "The fish in my order smelled bad when I opened the pack.", 2, 12], ["AGENT_BOT", BOT, 2, 12], ["STAFF", "We are very sorry. Please do not eat it. Our quality team is checking the batch that came to your store that morning and we will update you here today.", 2, 13]] },
    { who: shoppers[2], category: "OTHER", priority: "LOW", status: "CLOSED", source: "USER", summary: "Please delete my old saved address", msgs: [["USER", "Please delete the address I saved in Pune, I have moved.", 6, 9], ["STAFF", "Done. The old address has been removed from your account.", 6, 12]] },
    { who: shoppers[3], category: "WEBSITE_PROBLEM", priority: "NORMAL", status: "OPEN", source: "AGENT", summary: "The cart page did not load", msgs: [["USER", "The cart page showed a blank screen for a while.", 1, 19], ["AGENT_BOT", BOT, 1, 19]] },
    { who: shoppers[4], category: "UNANSWERED_QUESTION", priority: "LOW", status: "RESOLVED", source: "AGENT", summary: "Asked about gift cards", msgs: [["USER", "Do you sell gift cards?", 3, 15], ["AGENT_BOT", BOT, 3, 15], ["STAFF", "We do not offer gift cards yet. We have noted your request for the team. Thank you for the idea.", 2, 10]] },
    { who: shoppers[5], category: "DELIVERY", priority: "NORMAL", status: "IN_PROGRESS", source: "USER", summary: "Could the rider call before arriving?", msgs: [["USER", "The rider could not find our gate. Could he call before arriving next time?", 0, 7], ["STAFF", "Thanks for the feedback. We have added a note to your delivery address asking the rider to call first.", 0, 10]] },
    { who: shoppers[0], category: "OTHER", priority: "LOW", status: "OPEN", source: "USER", summary: "Please add more fish varieties", msgs: [["USER", "Feedback: it would be great to have squid and crab as well.", 0, 6]] },
  ];
  let ticketCount = 0;
  for (const sp of specs) {
    const order = sp.withOrder ? await prisma.order.findFirst({ where: { userId: sp.who.id, status: "DELIVERED" }, orderBy: { id: "desc" } }) : null;
    const when = (m: Msg) => slotStartsAt(addDays(demoDay, -m[2]), `${String(m[3]).padStart(2, "0")}:00`);
    const first = sp.msgs[0];
    await prisma.supportTicket.create({
      data: {
        userId: sp.who.id, orderId: order?.id ?? null, category: sp.category, priority: sp.priority, status: sp.status, source: sp.source, summary: sp.summary,
        details: `${first[1]} ${TAG_TICKET}`, createdAt: when(first),
        messages: { create: sp.msgs.map((m) => ({ author: m[0], body: m[1], createdAt: when(m) })) },
      },
    });
    ticketCount++;
  }
  console.log(`Support tickets: ${ticketCount} (open, in progress, resolved and closed, with conversations).`);
  console.log("Done. Run `npm run summaries:refresh` if you want the review summaries rebuilt.");
}

run().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); }).finally(() => prisma.$disconnect());
