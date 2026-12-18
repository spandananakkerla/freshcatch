// Builds the "Customers say" summary for every product with 3 or more reviews (and removes it below 3).
// Uses the AI when ANTHROPIC_API_KEY is set, otherwise the rule-based summary. Safe to repeat.
//
//   npx tsx prisma/refresh-summaries.ts <start of the expected host name> [--database <name>] [--skip slug,slug] [--only slug,slug] [--apply]
//
// Without --apply it only lists what it would rebuild and writes NOTHING. It prints the host and database name and stops if the host
// does not start with what you typed. --skip leaves the named products alone (for example one kept empty for a live demo); --only rebuilds just the named products.
import "dotenv/config";

const args = process.argv.slice(2);
const opt = (n: string) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const expected = args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--database" && args[i - 1] !== "--skip" && args[i - 1] !== "--only");
const APPLY = args.includes("--apply");
const skip = new Set((opt("--skip") ?? "").split(",").map((s) => s.trim()).filter(Boolean));
const only = new Set((opt("--only") ?? "").split(",").map((s) => s.trim()).filter(Boolean));

const raw = process.env.DATABASE_URL;
if (!raw) { console.error("DATABASE_URL is not set."); process.exit(1); }
const url = new URL(raw);
if (opt("--database")) url.pathname = `/${opt("--database")}`;
const host = url.hostname.split("-pooler")[0];
console.log(`Database host: ${host}`);
console.log(`Database name: ${url.pathname.slice(1)}`);
if (!expected) { console.error("Say which host you expect, for example: npx tsx prisma/refresh-summaries.ts ep-fragrant --database neondb"); process.exit(1); }
if (!host.startsWith(expected)) { console.error(`STOP: the host is ${host}, which does not start with "${expected}". Nothing was changed.`); process.exit(1); }
process.env.DATABASE_URL = url.toString(); // the services below read it when they load

async function main() {
  const { prisma } = await import("../src/backend/db/client");
  const { aiSummaryEnabled, refreshSummary } = await import("../src/backend/services/review-summary");
  const ids = (await prisma.review.groupBy({ by: ["productId"], _count: { _all: true } }));
  const all = await prisma.product.findMany({ select: { id: true, slug: true } });
  console.log(aiSummaryEnabled() ? "AI summaries on (key found)" : "No key: rule-based summaries");
  let n = 0;
  for (const p of all) {
    const g = ids.find((x) => x.productId === p.id);
    if (!g) continue;
    if (skip.has(p.slug) || (only.size > 0 && !only.has(p.slug))) { if (skip.has(p.slug)) console.log(`${p.slug}: skipped`); continue; }
    if (!APPLY) { console.log(`${p.slug}: ${g._count._all} reviews, would ${g._count._all >= 3 ? "rebuild" : "have no summary"}`); continue; }
    console.log(`${p.slug}: ${await refreshSummary(p.id, { ai: true })}`);
    n++;
  }
  console.log(APPLY ? `Done: ${n} products processed.` : "Dry run: nothing was written. Add --apply to write.");
  await prisma.$disconnect();
}
main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
