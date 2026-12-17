import { prisma } from "@/backend/db/client";
import { getOrCreateDish } from "@/backend/services/dish-recipes";
import type { Answer } from "@/backend/services/jinn/fallback";
import type { CategoryKey, CutKey } from "@/shared/labels";
import { dishWords, sameWord, specificWords, categoryOf } from "@/shared/rules/dish-match";
import type { Lang } from "@/shared/rules/jinn-text";
import { handWrittenRecipes, type Recipe } from "@/shared/rules/recipes";

// Recipe answers for Jinn (D-150, D-160): a dish the site's product pages already have is given in full with a link to its page;
// otherwise the saved dish table is used (written once by the AI, instant afterwards); a dish that is not made from FreshCatch
// products is declined. No outside links are ever given.

interface Candidate { recipe: Recipe; product: { id: number; slug: string; name: string; category: string } }

async function loadCandidates(): Promise<Candidate[]> {
  const cuts = await prisma.productCut.findMany({ where: { active: true, product: { active: true } }, include: { product: true, recipes: true } });
  const all: Candidate[] = [];
  for (const c of cuts) {
    const rs = c.recipes ? (c.recipes.recipes as unknown as Recipe[]) : handWrittenRecipes(c.product.slug, c.product.category as CategoryKey, c.cut as CutKey, c.product.name);
    for (const recipe of rs) all.push({ recipe, product: { id: c.product.id, slug: c.product.slug, name: c.product.name, category: c.product.category } });
  }
  return all;
}

const LABELS: Record<Lang, { fromSite: (p: string) => string; written: string; ingredients: string; steps: string; buy: (p: string) => string; cannot: string }> = {
  en: { cannot: "I'm sorry, I can't suggest that one: it needs something FreshCatch does not sell. I can suggest recipes with our chicken, mutton, fish or prawns.", fromSite: (p) => `from our ${p} recipe ideas`, written: "AI-written recipe", ingredients: "Ingredients", steps: "Steps", buy: (p) => `You can order ${p} from us: open the ${p} card below.` },
  hinglish: { cannot: "Maaf kijiye, yeh recipe main nahin bata sakta: isme woh cheez chahiye jo FreshCatch nahin bechta. Hamare chicken, mutton, machli ya prawns ki recipes bata sakta hoon.", fromSite: (p) => `hamare ${p} recipe ideas se`, written: "AI-written recipe", ingredients: "Samagri", steps: "Vidhi", buy: (p) => `${p} aap hamse order kar sakte hain: neeche ka ${p} card kholiye.` },
  hi: { cannot: "माफ़ कीजिए, यह रेसिपी मैं नहीं बता सकता: इसमें वह चीज़ चाहिए जो FreshCatch नहीं बेचता। मैं हमारे चिकन, मटन, मछली या झींगे की रेसिपी बता सकता हूँ।", fromSite: (p) => `हमारे ${p} रेसिपी आइडिया से`, written: "AI द्वारा लिखी गई रेसिपी", ingredients: "सामग्री", steps: "विधि", buy: (p) => `आप ${p} हमसे ऑर्डर कर सकते हैं: नीचे दिया ${p} कार्ड खोलिए।` },
};

function format(r: { ingredients: string[]; steps: string[] }, firstLine: string, tail: string, lang: Lang): string {
  const L = LABELS[lang];
  return `${firstLine}\n${L.ingredients}:\n${r.ingredients.map((i) => `• ${i}`).join("\n")}\n${L.steps}:\n${r.steps.map((s, n) => `${n + 1}. ${s}`).join("\n")}${tail ? `\n${tail}` : ""}`;
}

/**
 * The recipe a customer asked for, or null when this is not a question about one particular dish (the caller then lists
 * recipe ideas or declines). `ai` is true when the answer came from the dish table or the AI.
 */
export async function answerRecipe(message: string, lang: Lang): Promise<(Answer & { ai: boolean }) | null> {
  const words = dishWords(message);
  const specific = specificWords(words);
  if (specific.length === 0) return null; // no dish named: "recipe for chicken" lists ideas for the product

  // 1. The site's own product-page recipes: given in full, with their page.
  const all = await loadCandidates();
  const cat = categoryOf(words);
  const matches = all
    .filter((c) => specific.every((w) => dishWords(c.recipe.title).some((t) => sameWord(w, t))) && (!cat || c.product.category === cat))
    .sort((x, y) => x.recipe.minutes - y.recipe.minutes);
  const hit = matches[0];
  if (hit) {
    const p = hit.product;
    // The library lists the main item without an amount; a 500 g pack (what the site's serving sizes use) is stated so every ingredient has a quantity.
    const withQty = { ...hit.recipe, ingredients: hit.recipe.ingredients.map((x, i) => (i === 0 && !/\d/.test(x) ? `500 g ${x}` : x)) };
    return { ai: false, reply: format(withQty, `${hit.recipe.title} (${hit.recipe.minutes} min), ${LABELS[lang].fromSite(p.name)} [RCP-${p.id}]`, "", lang), sources: [{ id: `RCP-${p.id}`, title: `${p.name} recipe ideas`, url: `/products/${p.slug}#recipes` }] };
  }

  // 2. The dish table: saved dishes are instant; a new dish is written once by the AI and saved.
  const r = await getOrCreateDish(message, "chat");
  if (!r) return null;
  if (r.kind === "declined") return { ai: true, reply: LABELS[lang].cannot, sources: [] };
  const d = r.dish;
  const L = LABELS[lang];
  return { ai: r.kind === "generated", reply: format(d, `${L.written}: ${d.title} (${d.minutes} min)`, `${L.buy(d.product.name)} [PRD-${d.product.id}]`, lang), sources: [{ id: `PRD-${d.product.id}`, title: d.product.name, url: `/products/${d.product.slug}` }] };
}
