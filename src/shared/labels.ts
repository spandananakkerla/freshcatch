export type CategoryKey = "CHICKEN" | "MUTTON" | "FISH" | "PRAWNS";
export type CutKey = "WHOLE" | "CURRY_CUT" | "BONELESS" | "WHOLE_SKIN_ON" | "WHOLE_SKIN_OFF";
export type TagKey = "BIRYANI" | "CURRY" | "GRILL_BBQ" | "HIGH_PROTEIN_KETO";

export const CATEGORY_LABELS: Record<CategoryKey, string> = {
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

export const isCategory = (v: string | undefined): v is CategoryKey => !!v && v in CATEGORY_LABELS;
export const isTag = (v: string | undefined): v is TagKey => !!v && v in TAG_LABELS;
