import { prisma } from "@/backend/db/client";
import type { FaqGroup } from "@/shared/types/faq";


/** Published questions, grouped by category in the order they were written. */
export async function listFaqGroups(): Promise<FaqGroup[]> {
  const rows = await prisma.faqItem.findMany({ where: { published: true }, orderBy: [{ sortOrder: "asc" }, { id: "asc" }] });
  const groups = new Map<string, FaqGroup>();
  for (const r of rows) {
    const g = groups.get(r.category) ?? { category: r.category, items: [] };
    g.items.push({ id: r.id, question: r.question, answer: r.answer });
    groups.set(r.category, g);
  }
  return [...groups.values()];
}
