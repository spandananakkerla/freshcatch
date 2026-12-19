// Makes today's stock agree with today's demo orders (D-181). prisma/seed-demo.ts writes today's demo orders as finished or in
// progress WITHOUT touching stock, so the Catch Board looked full next to five delivered orders. This script applies them:
//   * a Delivered demo order for today: the batch on hand goes down by the gross weight, with a CONSUME movement;
//   * a Placed, Confirmed, Packing, Packed or Out for delivery demo order for today: the gross weight is reserved, with a RESERVE movement.
// Cancelled orders and orders of other days are not touched. Only orders whose payment id starts with "DEMOSEED-" count, so live
// orders (already handled by checkout) are never counted twice. Run it ONCE after seed-demo.ts: it skips any order item that
// already has a "Demo backfill" movement, so a second run changes nothing. If seed-demo.ts is run again (it deletes its orders),
// the earlier backfill stays, so run seed-demo.ts and then this script on a day's fresh stock only.
//
//   npx tsx prisma/backfill-demo-stock.ts <start of the expected host name> [--database <name>] [--skip-first-store] [--apply]
//
// Without --apply it only prints what it would do. It prints the host and database name and stops if the host does not
// start with what you typed. Never reserves more than a batch has free: a shortfall is reported and skipped.
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { dayKey, istToday } from "../src/shared/rules/time";

const args = process.argv.slice(2);
const opt = (n: string) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const expected = args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--database");
const APPLY = args.includes("--apply");
const SKIP_FIRST = args.includes("--skip-first-store"); // leave the first store (Hyderabad) exactly as it is

const raw = process.env.DATABASE_URL;
if (!raw) { console.error("DATABASE_URL is not set."); process.exit(1); }
const url = new URL(raw);
if (opt("--database")) url.pathname = `/${opt("--database")}`;
const host = url.hostname.split("-pooler")[0];
console.log(`Database host: ${host}`);
console.log(`Database name: ${url.pathname.slice(1)}`);
if (!expected) { console.error("Say which host you expect, for example: npx tsx prisma/backfill-demo-stock.ts ep-fragrant --database neondb"); process.exit(1); }
if (!host.startsWith(expected)) { console.error(`STOP: the host is ${host}, which does not start with "${expected}". Nothing was changed.`); process.exit(1); }

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url.toString() }) });
const TAG = "Demo backfill";
const IN_PROGRESS = ["PLACED", "CONFIRMED", "PACKING", "PACKED", "OUT_FOR_DELIVERY"];

async function run() {
  const today = istToday();
  const firstStore = SKIP_FIRST ? (await prisma.darkStore.findFirst({ orderBy: { id: "asc" }, select: { id: true } }))?.id : undefined;
  const orders = await prisma.order.findMany({
    where: { ...(firstStore ? { darkStoreId: { not: firstStore } } : {}), slotInstance: { date: today }, status: { in: ["DELIVERED", ...IN_PROGRESS] as never[] }, payments: { some: { fakeTxnId: { startsWith: "DEMOSEED-" } } } },
    include: { items: { include: { productCut: { select: { productId: true } } } } },
    orderBy: { id: "asc" },
  });
  const done = new Set((await prisma.stockMovement.findMany({ where: { reason: { startsWith: TAG }, orderItemId: { not: null } }, select: { orderItemId: true } })).map((m) => m.orderItemId));
  let used = 0, reserved = 0, skipped = 0, short = 0, usedG = 0, reservedG = 0;
  for (const o of orders) {
    const delivered = o.status === "DELIVERED";
    for (const it of o.items) {
      if (done.has(it.id)) { skipped++; continue; }
      let need = delivered ? (it.actualGrossG ?? it.reservedGrossG) : it.reservedGrossG;
      const batches = await prisma.batch.findMany({ where: { darkStoreId: o.darkStoreId, productId: it.productCut.productId, expiresOn: { gte: today } }, orderBy: [{ expiresOn: "asc" }, { id: "asc" }] });
      for (const b of batches) {
        if (need <= 0) break;
        const take = Math.min(need, b.onHandG - b.reservedG);
        if (take <= 0) continue;
        need -= take;
        if (APPLY) {
          await prisma.$transaction([
            prisma.batch.update({ where: { id: b.id }, data: delivered ? { onHandG: { decrement: take } } : { reservedG: { increment: take } } }),
            prisma.stockMovement.create({ data: { batchId: b.id, type: delivered ? "CONSUME" : "RESERVE", grams: take, reason: `${TAG}: ${delivered ? "delivered" : "reserved"}, order #${o.id}`, orderItemId: it.id } }),
          ]);
        }
        if (delivered) { used++; usedG += take; } else { reserved++; reservedG += take; }
      }
      if (need > 0) { short++; console.log(`  shortfall: order #${o.id} item ${it.productName}: ${need} g not available (skipped)`); }
    }
  }
  console.log(`Today (${dayKey(today)}): ${orders.length} demo orders. ${APPLY ? "Applied" : "Would apply"}: ${used} delivered item(s) used ${(usedG / 1000).toFixed(1)} kg, ${reserved} in-progress item(s) reserved ${(reservedG / 1000).toFixed(1)} kg. Already done: ${skipped}. Shortfalls: ${short}.`);
  if (!APPLY) console.log("Dry run: nothing was written. Add --apply to write.");
}

run().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); }).finally(() => prisma.$disconnect());
