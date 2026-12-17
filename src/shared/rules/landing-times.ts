// Starting landing times (IST) for the seeded products (D-176). They are copied into each product's own "usual landing time" (set by the admin in
// the product form), which the daily roll-over and the Add stock form use. This table is only the starting point and the fallback.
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

/** "HH:MM" on a 24-hour clock, or null when it is fine. */
export const landingTimeProblem = (v: string): string | null => (/^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? null : "Enter a time like 06:15.");

/** The time the product's stock usually lands: the admin's own value, else the starting table, else the default. */
export const landingClockFor = (p: { slug: string; usualLandingTime?: string | null }): string => p.usualLandingTime ?? usualLandingClock(p.slug);
