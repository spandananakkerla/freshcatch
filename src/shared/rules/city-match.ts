// Match what a person typed against our own store cities before asking a map service (D-087).
// Fast, works offline, and survives common misspellings such as "Banglore".

/** Old names and common spellings, mapped to the city name we use. */
const ALIASES: Record<string, string> = {
  bangalore: "bengaluru",
  bombay: "mumbai",
  madras: "chennai",
  calcutta: "kolkata",
  "new delhi": "delhi",
  "delhi ncr": "delhi",
  poona: "pune",
};

const norm = (s: string) => s.trim().toLowerCase().replace(/[^a-z\s]/g, "").replace(/\s+/g, " ");

function editDistance(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}

/** The store city a typed place means, or null when it is not one of ours (the map service then decides). */
export function matchCity(query: string, cities: string[]): string | null {
  let q = norm(query);
  if (q.length < 3) return null;
  q = ALIASES[q] ?? q;
  const exact = cities.find((c) => norm(c) === q);
  if (exact) return exact;
  if (q.length < 5) return null; // too short to guess safely
  let best: { city: string; d: number } | null = null;
  for (const c of cities) {
    const names = [norm(c), ...Object.entries(ALIASES).filter(([, v]) => v === norm(c)).map(([k]) => k)];
    for (const n of names) {
      const d = editDistance(q, n);
      if (d <= 2 && (!best || d < best.d)) best = { city: c, d };
    }
  }
  return best?.city ?? null;
}
