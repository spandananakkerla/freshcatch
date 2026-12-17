// The usual time of day each product's fresh stock lands (IST), by product (D-176). The daily demo roll-over uses it, so every day's
// "landed" time is the product's own, instead of copying yesterday's (which let one early visit make every product land at the same time).
export const USUAL_LANDING: Record<string, string> = {
"seer-fish": "05:40",
  "rohu-fish": "06:10",
  "catla-fish": "06:15",
  "pomfret-fish": "05:30",
  "basa-fish": "06:00",
  "tiger-prawns": "05:55",
  "small-prawns": "05:55",
  "broiler-chicken": "07:00",
  "country-chicken": "07:00",
  "chicken-breast": "07:00",
  "chicken-drumsticks": "07:00",
  "hilsa-fish": "05:45",
  "mackerel-fish": "05:35",
  "sardine-fish": "05:35",
  "rawas-fish": "05:40",
  "bhetki-fish": "05:50",
  "chicken-wings": "07:00",
  "chicken-thigh": "07:00",
  "chicken-keema": "07:00",
  "mutton-chops": "06:30",
  "mutton-keema": "06:30",
  "goat-mutton": "06:30",
  "mutton-leg": "06:30",
};

export const DEFAULT_LANDING = "06:00";

/** "HH:MM" in IST when this product's stock usually lands. */
export const usualLandingClock = (slug: string): string => USUAL_LANDING[slug] ?? DEFAULT_LANDING;
