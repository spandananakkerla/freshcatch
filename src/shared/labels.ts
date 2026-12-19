/** The key of a category (CHICKEN, FARM_EGGS ...). Categories are records an admin can add (D-202), so this is no longer a fixed list. */
export type CategoryKey = string;
export type CutKey = "WHOLE" | "CURRY_CUT" | "BONELESS" | "WHOLE_SKIN_ON" | "WHOLE_SKIN_OFF";
export type TagKey = "BIRYANI" | "CURRY" | "GRILL_BBQ" | "HIGH_PROTEIN_KETO";

/** The names of the four categories that came with the shop. Only a fallback: the real names come from the database. */
export const CATEGORY_LABELS: Record<string, string> = {
  CHICKEN: "Chicken",
  MUTTON: "Mutton",
  FISH: "Fish",
  PRAWNS: "Prawns",
};

export const TAG_LABELS: Record<TagKey, string> = {
  BIRYANI: "Biryani",
  CURRY: "Curry",
  GRILL_BBQ: "Grill / BBQ",
  HIGH_PROTEIN_KETO: "High-protein / Keto",
};

export function cutLabel(category: CategoryKey, cut: CutKey): string {
  if (category === "PRAWNS") {
    if (cut === "BONELESS") return "Peeled and deveined";
  }
  switch (cut) {
    case "WHOLE": return "Whole";
    case "CURRY_CUT": return "Curry cut";
    case "BONELESS": return "Boneless";
    case "WHOLE_SKIN_ON": return "Whole, skin-on";
    case "WHOLE_SKIN_OFF": return "Whole, skin-off";
  }
}

/** Whether the text looks like a category key. Whether it exists is decided from the database. */
export const isCategory = (v: string | undefined): v is CategoryKey => !!v && /^[A-Z][A-Z0-9_]{1,29}$/.test(v);

/** A category's name from a list of names, falling back to the built-in names, then to a readable form of the key. */
export function categoryLabel(key: string, names?: Record<string, string>): string {
  return names?.[key] ?? CATEGORY_LABELS[key] ?? key.toLowerCase().replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
}
export const isTag = (v: string | undefined): v is TagKey => !!v && v in TAG_LABELS;
