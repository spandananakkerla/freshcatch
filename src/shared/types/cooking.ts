// What the cooking box shows (D-169). The server builds it; the page only displays it and adds to the cart through the normal cart API.
export interface CookingCut { id: number; label: string; pricePerKgPaise: number; maxNetG: number; available: boolean }
export type CookingPlan =
  | { kind: "unknown" } // not a dish we can place
  | { kind: "declined" } // needs something FreshCatch does not sell
  | {
      kind: "plan";
      dish: { title: string; minutes: number; ingredients: string[]; steps: string[]; fresh: boolean };
      product: { slug: string; name: string };
      cuts: CookingCut[];
      suggestion: { cutId: number; netG: number; pricePaise: number } | null; // null: the product is sold out here
      alternatives: { slug: string; name: string; fromPricePerKgPaise: number }[];
    };
