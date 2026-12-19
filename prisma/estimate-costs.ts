// Fills a DEMO cost estimate on stock lots that have no cost yet (D-200), so the margin, waste-cost and stock-value pages have numbers to
// show for stock created before the cost column existed. The estimate is the best cut's price per received kg times 70% (see
// src/shared/rules/cost.ts) and every lot it touches is labelled "estimate". A cost an admin typed is never changed.
//
//   npx tsx prisma/estimate-costs.ts <start of the expected host name> [--database <name>] [--apply]
//
// Without --apply it only prints what it would do. It prints the host and database name and stops if the host does not start with what
// you typed. Safe to repeat: it only touches lots whose cost is empty.
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { estimateCostPerKgPaise } from "../src/shared/rules/cost";

const args = process.argv.slice(2);
const opt = (n: string) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const expected = args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--database");
const APPLY = args.includes("--apply");

const raw = process.env.DATABASE_URL;
if (!raw) { console.error("DATABASE_URL is not set."); process.exit(1); }
const url = new URL(raw);
if (opt("--database")) url.pathname = `/${opt("--database")}`;
const host = url.hostname.split("-pooler")[0];
console.log(`Database host: ${host}`);
console.log(`Database name: ${url.pathname.slice(1)}`);
if (!expected) { console.error("Say which host you expect, for example: npx tsx prisma/estimate-costs.ts ep-fragrant --database neondb"); process.exit(1); }
if (!host.startsWith(expected)) { console.error(`STOP: the host is ${host}, which does not start with "${expected}". Nothing was changed.`); process.exit(1); }

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url.toString() }) });

async function run() {
  const products = await prisma.product.findMany({ select: { id: true, name: true, cuts: { where: { active: true }, select: { pricePerKgPaise: true, yieldPercent: true } } } });
  const est = new Map(products.map((p) => [p.id, estimateCostPerKgPaise(p.cuts)]));
  const batches = await prisma.batch.findMany({ where: { costPerKgPaise: null }, select: { id: true, productId: true } });
  let n = 0, skipped = 0;
  for (const b of batches) {
    const c = est.get(b.productId);
    if (c == null) { skipped++; continue; }
    n++;
    if (APPLY) await prisma.batch.update({ where: { id: b.id }, data: { costPerKgPaise: c, costEstimated: true } });
  }
  console.log(`Lots without a cost: ${batches.length}. ${APPLY ? "Estimated" : "Would estimate"}: ${n}. No price to estimate from: ${skipped}.`);
  if (!APPLY) console.log("Dry run: nothing was written. Add --apply to write.");
}

run().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); }).finally(() => prisma.$disconnect());
