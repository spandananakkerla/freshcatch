// Adds demo orders to every store except the first (Hyderabad): Bengaluru and Pune, which seed-demo.ts gives one order each, and
// the five it leaves empty. An examiner who switches to Delhi, Kolkata, Mumbai, Chennai or Ahmedabad also finds orders, slot bookings and a 7-day sales table (D-182).
// It only ADDS rows, never deletes: Hyderabad is never touched, and a store that already has 3 or more demo orders for
// the demo day is skipped, so a second run changes nothing.
//
//   npx tsx prisma/seed-demo-stores.ts <start of the expected host name> [--database <name>] [--demo-day YYYY-MM-DD] [--apply]
//
// Without --apply it only prints what it would do. It stops if the host does not start with what you typed. Orders carry the same
// "DEMOSEED-" payment tag as seed-demo.ts, so that script's --remove also removes them. Run AFTER seed-demo.ts, then run
// backfill-demo-stock.ts (it makes today's stock agree with these orders; visit each store once first so its stock exists).
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { BANKS, WALLET_PROVIDERS } from "../src/shared/rules/payment";
import { demoStartAt, demoTimeline } from "../src/shared/rules/progress";
import { addDays, dayKey, istToday, slotStartsAt } from "../src/shared/rules/time";
import { grossForNetG, linePricePaise } from "../src/shared/rules/weights";

const args = process.argv.slice(2);
const opt = (n: string) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const expected = args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--database" && args[i - 1] !== "--demo-day");
const APPLY = args.includes("--apply");

const raw = process.env.DATABASE_URL;
if (!raw) { console.error("DATABASE_URL is not set."); process.exit(1); }
const url = new URL(raw);
if (opt("--database")) url.pathname = `/${opt("--database")}`;
const host = url.hostname.split("-pooler")[0];
console.log(`Database host: ${host}`);
console.log(`Database name: ${url.pathname.slice(1)}`);
if (!expected) { console.error("Say which host you expect, for example: npx tsx prisma/seed-demo-stores.ts ep-fragrant --database neondb"); process.exit(1); }
if (!host.startsWith(expected)) { console.error(`STOP: the host is ${host}, which does not start with "${expected}". Nothing was changed.`); process.exit(1); }

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url.toString() }) });
const TAG_TXN = "DEMOSEED-";
const TAG_ADDR = "Demo Heights (fictional)";
const SHOPPERS = ["asha.reddy", "vikram.singh", "meera.nair", "arjun.kapoor", "fatima.sheikh", "rohan.desai"].map((n) => `${n}@freshcatch.test`);
type Status = "CONFIRMED" | "PACKING" | "OUT_FOR_DELIVERY" | "DELIVERED";

async function run() {
  const demoDay = opt("--demo-day") ? new Date(`${opt("--demo-day")}T00:00:00.000Z`) : istToday();
  if (Number.isNaN(demoDay.getTime())) throw new Error("--demo-day must look like 2026-12-19");
  const [stores, cuts, users, settings] = await Promise.all([
    prisma.darkStore.findMany({ where: { active: true }, orderBy: { id: "asc" }, include: { slotTemplates: { orderBy: { startTime: "asc" } } } }),
    prisma.productCut.findMany({ where: { active: true, product: { active: true } }, include: { product: true } }),
    prisma.user.findMany({ where: { email: { in: SHOPPERS } }, orderBy: { id: "asc" } }),
    prisma.appSetting.findMany({ where: { key: { in: ["gst_items_percent", "gst_fees_percent", "cleaning_fee_paise", "slot_capacity_default"] } } }),
  ]);
  if (users.length < 6) throw new Error("The seeded fictional shoppers are missing.");
  const setting = (k: string, d: number) => { const v = settings.find((s) => s.key === k)?.value; return typeof v === "number" ? v : d; };
  const gstItems = setting("gst_items_percent", 0), gstFees = setting("gst_fees_percent", 18), globalCap = setting("slot_capacity_default", 10);
  const targets = stores.slice(1); // every store except the first (Hyderabad), which is never touched
  console.log(`Demo day: ${dayKey(demoDay)}  Stores to fill: ${targets.map((s) => s.name).join(", ") || "none"}`);
  if (!APPLY) console.log("DRY RUN: nothing will be written. Add --apply to write.");

  const cut = (slug: string, c: string) => { const x = cuts.find((y) => y.product.slug === slug && y.cut === c) ?? cuts.find((y) => y.product.slug === slug); if (!x) throw new Error(`Product ${slug} not found`); return x; };
  // Per store: [day offset, slot index, status, who, payment, lines]. Same shape for every store; the shopper rotates by store.
  const plan: Array<{ off: number; slot: number; status: Status; pay: "CARD" | "WALLET" | "NETBANKING" | "COD"; lines: Array<[string, string, number, number]> }> = [
    { off: -2, slot: 1, status: "DELIVERED", pay: "CARD", lines: [["broiler-chicken", "CURRY_CUT", 1000, 1]] },
    { off: -1, slot: 0, status: "DELIVERED", pay: "WALLET", lines: [["rohu-fish", "WHOLE", 500, 2]] },
    { off: -1, slot: 2, status: "DELIVERED", pay: "COD", lines: [["goat-mutton", "CURRY_CUT", 500, 1], ["broiler-chicken", "CURRY_CUT", 500, 1]] },
    { off: 0, slot: 0, status: "DELIVERED", pay: "CARD", lines: [["tiger-prawns", "WHOLE", 500, 1]] },
    { off: 0, slot: 1, status: "DELIVERED", pay: "NETBANKING", lines: [["chicken-breast", "BONELESS", 500, 1]] },
    { off: 0, slot: 3, status: "PACKING", pay: "WALLET", lines: [["pomfret-fish", "WHOLE", 500, 1]] },
    { off: 0, slot: 4, status: "CONFIRMED", pay: "CARD", lines: [["country-chicken", "CURRY_CUT", 500, 1]] },
  ];

  let created = 0, skipped = 0;
  for (const [si, store] of targets.entries()) {
    const already = await prisma.order.count({ where: { darkStoreId: store.id, payments: { some: { fakeTxnId: { startsWith: TAG_TXN } } }, slotInstance: { date: demoDay } } });
    if (already >= 3) { console.log(`  ${store.name}: already has ${already} demo orders for the demo day, skipped`); skipped++; continue; } // Bengaluru and Pune have one each from seed-demo.ts and get the full set
    console.log(`  ${store.name}: ${plan.length} orders`);
    if (!APPLY) { created += plan.length; continue; }
    const address = async (userId: number) => {
      const found = await prisma.address.findFirst({ where: { userId, city: store.city }, orderBy: { id: "asc" } });
      if (found) return found.id;
      return (await prisma.address.create({ data: { userId, label: "Home", line1: `Flat ${200 + si}, ${TAG_ADDR}`, area: null, city: store.city, pincode: "500001", lat: store.lat, lng: store.lng, phone: `90000${String(userId).padStart(5, "0")}`, isDefault: false } })).id;
    };
    for (const [k, p] of plan.entries()) {
      const user = users[(si + k) % users.length];
      const day = addDays(demoDay, p.off);
      const tpl = store.slotTemplates[Math.min(p.slot, store.slotTemplates.length - 1)];
      const slotStart = slotStartsAt(day, tpl.startTime), dayStart = slotStartsAt(day, "06:00");
      const createdAt = new Date(Math.max(dayStart.getTime(), slotStart.getTime() - (3 + (k % 3)) * 3600_000));
      const inst = await prisma.slotInstance.upsert({ where: { templateId_date: { templateId: tpl.id, date: day } }, create: { templateId: tpl.id, date: day, capacity: tpl.capacity ?? store.slotCapacity ?? globalCap }, update: {} });
      const lines = p.lines.map(([slug, c, netG, qty]) => ({ cut: cut(slug, c), netG, qty }));
      const subtotal = lines.reduce((s, l) => s + linePricePaise(l.cut.pricePerKgPaise, l.netG) * l.qty, 0), total = subtotal + store.deliveryFeePaise;
      const done = p.status === "DELIVERED";
      const o = await prisma.order.create({ data: { userId: user.id, darkStoreId: store.id, addressId: await address(user.id), slotInstanceId: inst.id, status: p.status, subtotalPaise: subtotal, deliveryFeePaise: store.deliveryFeePaise, totalPaise: total, gstItemsPercent: gstItems, gstFeesPercent: gstFees, paymentMethod: p.pay, needsAttention: false, stockPending: false, isDemo: false, createdAt } });
      for (const l of lines) for (let i = 0; i < l.qty; i++) {
        await prisma.orderItem.create({ data: { orderId: o.id, productCutId: l.cut.id, productName: l.cut.product.name, cutName: l.cut.cut === "CURRY_CUT" ? "Curry cut" : l.cut.cut === "BONELESS" ? "Boneless" : "Whole", pricePerKgPaise: l.cut.pricePerKgPaise, yieldPercent: l.cut.yieldPercent, orderedNetG: l.netG, reservedGrossG: grossForNetG(l.netG, l.cut.yieldPercent), actualGrossG: done ? grossForNetG(l.netG, l.cut.yieldPercent) : null, packedNetG: done ? l.netG : null, linePaise: linePricePaise(l.cut.pricePerKgPaise, l.netG), cleaningFeePaise: 0 } });
      }
      const provider = p.pay === "WALLET" ? WALLET_PROVIDERS[si % WALLET_PROVIDERS.length] : p.pay === "NETBANKING" ? BANKS[si % BANKS.length] : p.pay === "CARD" ? "CARD" : null;
      await prisma.payment.create({ data: { orderId: o.id, method: p.pay, provider, status: p.pay === "COD" ? (done ? "COLLECTED" : "PENDING") : "SUCCESS", last4: p.pay === "CARD" ? "1111" : null, fakeTxnId: `${TAG_TXN}S${o.id}`, amountPaise: total, createdAt } });
      await prisma.orderEvent.create({ data: { orderId: o.id, status: "PLACED", source: "SYSTEM", note: p.pay === "COD" ? "Order placed. Pay on delivery." : "Order placed. Payment received.", at: createdAt } });
      for (const st of demoTimeline(demoStartAt(createdAt, dayStart), slotStart)) {
        await prisma.orderEvent.create({ data: { orderId: o.id, status: st.status, source: "DEMO_SIM", note: st.note, at: st.at } });
        if (st.status === p.status) break;
      }
      created++;
    }
  }
  if (APPLY) { // slot counts follow the orders (same rule as seed-demo.ts)
    const inst = await prisma.slotInstance.findMany({ select: { id: true, bookedCount: true } });
    const counts = await prisma.order.groupBy({ by: ["slotInstanceId"], where: { status: { not: "CANCELLED" } }, _count: { _all: true } });
    const map = new Map(counts.map((c) => [c.slotInstanceId, c._count._all]));
    for (const i of inst) { const n = map.get(i.id) ?? 0; if (n !== i.bookedCount) await prisma.slotInstance.update({ where: { id: i.id }, data: { bookedCount: n } }); }
  }
  console.log(`${APPLY ? "Created" : "Would create"} ${created} orders in ${targets.length - skipped} stores (${skipped} skipped).`);
}

run().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); }).finally(() => prisma.$disconnect());
