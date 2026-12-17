import { getOrCreateDish } from "@/backend/services/dish-recipes";
import { getProduct, listProducts } from "@/backend/services/catalogue";
import { cutLabel } from "@/shared/labels";
import { suggestedCut, suggestedPack } from "@/shared/rules/cooking";
import { linePricePaise } from "@/shared/rules/weights";
import type { CookingPlan } from "@/shared/types/cooking";
import type { StoreForStock } from "@/backend/services/catalogue";

// The cooking box (D-169): a dish name in, a basket out. The dish comes from the saved dish table (instant), or the AI writes it
// once and it is saved. Only FreshCatch products are suggested, with this store's real stock and prices.

export async function planCooking(text: string, store: StoreForStock): Promise<CookingPlan> {
  const r = await getOrCreateDish(text.slice(0, 120), "cooking");
  if (!r) return { kind: "unknown" };
  if (r.kind === "declined") return { kind: "declined" };
  const d = r.dish;
  const product = await getProduct(store, d.product.slug);
  if (!product) return { kind: "unknown" };
  const cuts = product.cuts.map((c) => ({ id: c.id, label: cutLabel(product.category, c.cut), pricePerKgPaise: c.pricePerKgPaise, maxNetG: c.maxNetG, available: c.available }));
  const pick = suggestedCut(cuts, `${d.title} ${d.ingredients.join(" ")}`);
  const want = suggestedPack(d.ingredients);
  const alternatives = pick ? [] : (await listProducts(store, { category: product.category, inStockOnly: true })).filter((p) => p.id !== product.id).slice(0, 3).map((p) => ({ slug: p.slug, name: p.name, fromPricePerKgPaise: p.fromPricePerKgPaise }));
  return {
    kind: "plan",
    dish: { title: d.title, minutes: d.minutes, ingredients: d.ingredients, steps: d.steps, fresh: !d.fromSavedTable },
    product: { slug: product.slug, name: product.name },
    cuts,
    suggestion: pick ? { cutId: pick.id, netG: Math.min(want, Math.floor(pick.maxNetG / 250) * 250) || 250, pricePaise: linePricePaise(pick.pricePerKgPaise, Math.min(want, Math.floor(pick.maxNetG / 250) * 250) || 250) } : null,
    alternatives,
  };
}
