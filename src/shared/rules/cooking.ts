import { PACK_SIZES_G, type PackSizeG } from "./weights";

// The cooking box (D-169): from a dish's ingredient list, which pack size and which cut to suggest. Pure code, so it can be tested.

/** The weight (g) of the main item: the first ingredient that states a weight ("500 g chicken wings", "1 kg mutton"). Null if none. */
export function mainItemGrams(ingredients: string[]): number | null {
  for (const line of ingredients.slice(0, 3)) {
    const kg = /(\d+(?:\.\d+)?)\s*kg\b/i.exec(line);
    if (kg) return Math.round(Number(kg[1]) * 1000);
    const g = /(\d+)\s*(?:g|gm|gms|gram|grams)\b/i.exec(line);
    if (g) return Number(g[1]);
  }
  return null;
}

/** The nearest pack size we sell (250, 500 or 1000 g) to the dish's main item; 500 g when the recipe gives no weight. */
export function suggestedPack(ingredients: string[]): PackSizeG {
  const want = mainItemGrams(ingredients);
  if (!want) return 500;
  return PACK_SIZES_G.reduce((best, s) => (Math.abs(s - want) < Math.abs(best - want) ? s : best), PACK_SIZES_G[0]) as PackSizeG;
}

export interface CutChoice { id: number; label: string; available: boolean; maxNetG: number }

/** The cut to suggest: one whose name the recipe's text mentions ("boneless", "curry cut", "whole", "fillet"), else the first one that can be bought. */
export function suggestedCut<T extends CutChoice>(cuts: T[], recipeText: string): T | null {
  const text = recipeText.toLowerCase();
  const buyable = cuts.filter((c) => c.available);
  // Cooking phrases that point to a cut even when the cut's own name is not in the text.
  const HINTS: [RegExp, RegExp][] = [
    [/\b(cut into (pieces|chunks)|pieces|chunks|bone-in|on the bone)\b/, /curry/],
    [/\b(cubes?|cubed|strips?|bite-?size|boneless|fillets?)\b/, /boneless|fillet/],
    [/\b(mince|minced|keema)\b/, /mince|keema/],
    [/\b(whole|stuffed|grilled whole|clean(ed)? and score)\b/, /whole/],
  ];
  for (const [phrase, label] of HINTS) {
    if (!phrase.test(text)) continue;
    const hit = buyable.find((c) => label.test(c.label.toLowerCase()));
    if (hit) return hit;
  }
  const named = buyable.find((c) => c.label.toLowerCase().split(/[\s/,()-]+/).some((w) => w.length >= 4 && w !== "cut" && text.includes(w)));
  return named ?? buyable[0] ?? null;
}
