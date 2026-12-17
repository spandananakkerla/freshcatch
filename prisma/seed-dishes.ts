// Writes the popular dishes once with the AI and saves them in the DishRecipe table (D-160), so the chat and the cooking box can
// serve them instantly and for free.
//
//   npx tsx prisma/seed-dishes.ts <start of the expected host name> [--database <name>] [--apply]
//
// * Without --apply it only lists what it would write and writes nothing (and calls no AI).
// * It prints the host and database name and stops if the host does not start with what you typed.
// * Safe to run again: a dish that is already saved is skipped. Each dish is one small AI call (about a tenth of a cent).
import "dotenv/config";

const DISHES: Record<string, string[]> = {
  CHICKEN: [
    "Butter chicken", "Chicken tikka masala", "Tandoori chicken", "Chicken 65", "Chicken lollipop", "Pepper chicken", "Chicken korma", "Chicken biryani", "Home-style chicken curry",
    "Kadai chicken", "Chicken seekh kebab", "Chicken shawarma", "Chilli chicken", "Chicken manchurian", "Chicken do pyaza", "Andhra chicken fry", "Chicken cutlet", "Chicken soup",
    "Roast chicken", "Chicken malai tikka", "Hyderabadi chicken curry", "Chettinad chicken", "Chicken keema", "Garlic chicken", "Chicken stir-fry", "Chicken saag",
  ],
  MUTTON: [
    "Mutton curry", "Mutton rogan josh", "Mutton biryani", "Mutton keema masala", "Mutton fry", "Mutton korma", "Mutton kosha", "Mutton sukka", "Mutton seekh kebab", "Mutton chops fry",
    "Mutton do pyaza", "Mutton pepper fry", "Mutton nihari", "Mutton haleem", "Mutton saag", "Mutton kofta curry", "Mutton stew", "Mutton soup", "Mutton pulao", "Mutton keema pav",
    "Mutton chukka", "Mutton vindaloo", "Mutton dalcha", "Mutton galouti kebab", "Mutton handi", "Mutton masala",
  ],
  FISH: [
    "Fish fry", "Fish curry", "Fish tikka", "Fish moilee", "Grilled fish", "Fish fingers", "Fish biryani", "Fish tawa fry", "Fish amritsari", "Fish pulusu", "Fish masala",
    "Fish in coconut curry", "Fish cutlet", "Tandoori fish", "Fish koliwada", "Machher jhol", "Fish kebab", "Fish soup", "Fish pakora", "Fish patrani", "Fish pepper fry",
    "Garlic butter fish", "Chettinad fish curry", "Fish stew", "Fish roast", "Fish korma",
  ],
  PRAWNS: [
    "Prawn masala", "Prawn fry", "Garlic butter prawns", "Prawn curry", "Prawn biryani", "Chilli garlic prawns", "Prawn pepper fry", "Prawn koliwada", "Prawn malai curry", "Prawn tikka",
    "Prawn 65", "Prawn fried rice", "Prawn balchao", "Prawn sukka", "Prawn pulao", "Prawn cutlet", "Prawn stir-fry", "Prawn rava fry", "Prawn coconut curry", "Prawn tawa fry",
    "Prawn pakora", "Prawn soup", "Prawn ghee roast", "Prawn thokku", "Tandoori prawns", "Prawn masala fry",
  ],
};

const args = process.argv.slice(2);
const APPLY = args.includes("--apply");
const dbIndex = args.indexOf("--database");
const database = dbIndex >= 0 ? args[dbIndex + 1] : undefined;
const expected = args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--database");

const raw = process.env.DATABASE_URL;
if (!raw) { console.error("DATABASE_URL is not set."); process.exit(1); }
const url = new URL(raw);
if (database) url.pathname = `/${database}`;
const host = url.hostname.split("-pooler")[0];
console.log(`Database host: ${host}`);
console.log(`Database name: ${url.pathname.slice(1)}`);
if (!expected) { console.error("Say which host you expect, for example: npx tsx prisma/seed-dishes.ts ep-fragrant"); process.exit(1); }
if (!host.startsWith(expected)) { console.error(`STOP: the host is ${host}, which does not start with "${expected}". Nothing was changed.`); process.exit(1); }
process.env.DATABASE_URL = url.toString(); // the app's own database client reads this, so it must be set before it is loaded

async function main() {
  const { prisma } = await import("../src/backend/db/client");
  const { generateDish, saveDish } = await import("../src/backend/services/dish-recipes");
  const { recordAiUsage } = await import("../src/backend/services/ai-budget");
  const { findDish } = await import("../src/shared/rules/dish-match");

  const catalogue = await prisma.product.findMany({ where: { active: true }, select: { id: true, slug: true, name: true, category: true } });
  const have = await prisma.dishRecipe.findMany();
  const todo: { name: string; category: string }[] = [];
  for (const [category, names] of Object.entries(DISHES)) for (const name of names) if (!findDish(name, have)) todo.push({ name, category });
  console.log(`Dishes in the list: ${Object.values(DISHES).flat().length}; already saved: ${Object.values(DISHES).flat().length - todo.length}; to write: ${todo.length}`);
  if (!APPLY) { console.log("DRY RUN: nothing written, no AI called. Add --apply to write."); await prisma.$disconnect(); return; }

  let saved = 0; const declined: string[] = []; const failed: string[] = [];
  let next = 0;
  const worker = async () => {
    while (next < todo.length) {
      const d = todo[next++];
      try {
        const g = await generateDish(d.name, catalogue, (u) => recordAiUsage("recipe", process.env.AI_JINN_MODEL?.trim() || "claude-haiku-5-5", u as never), d.category);
        if (g === "declined") declined.push(d.name);
        else if (!g) failed.push(d.name);
        else { await saveDish(g, catalogue, d.name, "pregenerated"); saved++; }
      } catch (e) { failed.push(`${d.name} (${e instanceof Error ? e.name : "error"})`); }
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  console.log(`Saved: ${saved}. Declined by the AI (not made from our products): ${declined.length ? declined.join(", ") : "none"}. Failed: ${failed.length ? failed.join(", ") : "none"}.`);
  const count = await prisma.dishRecipe.groupBy({ by: ["category"], _count: true });
  console.log("Saved dishes per category:", count.map((c) => `${c.category} ${c._count}`).join(", "));
  await prisma.$disconnect();
}
main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
