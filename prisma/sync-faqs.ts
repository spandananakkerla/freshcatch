// Adds the FAQs from the seed data to the database, and updates the ones that changed (matched by question).
// Only FAQs are touched; nothing else is reset. Safe to repeat.
// With --prune, FAQs whose question is no longer in the seed list are removed (use after rewriting the list).
import "dotenv/config";
import { prisma } from "../src/backend/db/client";
import { faqs } from "./seed-data";

async function main() {
  let added = 0, updated = 0;
  for (const [i, f] of faqs.entries()) {
    const existing = await prisma.faqItem.findFirst({ where: { question: f.question } });
    if (existing) { await prisma.faqItem.update({ where: { id: existing.id }, data: { category: f.category, answer: f.answer, sortOrder: i } }); updated++; }
    else { await prisma.faqItem.create({ data: { category: f.category, question: f.question, answer: f.answer, sortOrder: i } }); added++; }
  }
  let removed = 0;
  if (process.argv.includes("--prune")) removed = (await prisma.faqItem.deleteMany({ where: { question: { notIn: faqs.map((f) => f.question) } } })).count;
  console.log(`FAQs: ${removed} removed, ${added} added, ${updated} updated, ${await prisma.faqItem.count()} in total`);
  await prisma.$disconnect();
}
main();
