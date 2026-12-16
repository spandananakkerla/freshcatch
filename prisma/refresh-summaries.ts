// Builds the "Customers say" summary for every product with 3 or more reviews (and removes it below 3).
// Uses the AI when ANTHROPIC_API_KEY is set, otherwise the rule-based summary. Safe to repeat.
import "dotenv/config";
import { prisma } from "../src/backend/db/client";
import { aiSummaryEnabled, refreshSummary } from "../src/backend/services/review-summary";

async function main() {
  const ids = (await prisma.review.groupBy({ by: ["productId"] })).map((g) => g.productId);
  const all = (await prisma.product.findMany({ select: { id: true, slug: true } }));
  console.log(aiSummaryEnabled() ? "AI summaries on (key found)" : "No key: rule-based summaries");
  for (const p of all) {
    if (!ids.includes(p.id)) continue;
    const how = await refreshSummary(p.id, { ai: true });
    console.log(`${p.slug}: ${how}`);
  }
  await prisma.$disconnect();
}
main();
