// One-off repair (D-176): gives today's demo stock batches each product's own usual landing time. A first visit before the usual time
// had made every product land "now" (for example all at 12:52 AM). Batches that have not reached their usual time yet are left alone.
//
//   npx tsx prisma/fix-landed-times.ts <start of the expected host name> [--database <name>] [--apply]
//
// Without --apply it only prints what it would change. It prints the host and database name and stops if the host does not
// start with what you typed. Only batches received today whose lot code starts with "DEMO-" are touched, and only their landedAt.
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { landingClockFor } from "../src/shared/rules/landing-times";
import { dayKey, istToday } from "../src/shared/rules/time";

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
if (!expected) { console.error("Say which host you expect, for example: npx tsx prisma/fix-landed-times.ts ep-fragrant --database neondb"); process.exit(1); }
if (!host.startsWith(expected)) { console.error(`STOP: the host is ${host}, which does not start with "${expected}". Nothing was changed.`); process.exit(1); }

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url.toString() }) });

async function run() {
  const today = istToday();
  const key = dayKey(today);
  const now = new Date();
  const batches = await prisma.batch.findMany({ where: { receivedOn: today, lotCode: { startsWith: "DEMO-" } }, include: { product: { select: { slug: true, name: true, usualLandingTime: true } } } });
  let changed = 0, waiting = 0;
  for (const b of batches) {
    const usual = new Date(`${key}T${landingClockFor(b.product)}:00+05:30`);
    if (usual > now) { waiting++; continue; } // not landed yet at its usual time: leave it
    if (b.landedAt && Math.abs(b.landedAt.getTime() - usual.getTime()) < 60_000) continue;
    changed++;
    if (APPLY) await prisma.batch.update({ where: { id: b.id }, data: { landedAt: usual } });
  }
  console.log(`Today (${key}): ${batches.length} demo batches. ${changed} ${APPLY ? "changed" : "would change"}, ${waiting} not yet at their usual landing time (left as they are).`);
  if (!APPLY) console.log("Dry run: nothing was written. Add --apply to write.");
}

run().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); }).finally(() => prisma.$disconnect());
