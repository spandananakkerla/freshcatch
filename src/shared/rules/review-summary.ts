// The "Customers say" summary (D-063, D-098): a rule-based version that needs no AI, and the check that any
// summary (rule-based or AI-written) must pass before it is shown.

export interface SummaryReview { rating: number; text: string | null }
export interface SummaryResult { summary: string; tags: string[] }

interface Theme { name: string; words: RegExp; bad: RegExp; verdicts: [good: string, mixed: string, poor: string] }

// What reviewers talk about. `words` finds a mention; `bad` finds a complaint inside a mention.
const THEMES: Theme[] = [
  { name: "Freshness", words: /\b(fresh|freshness|smell|smelled|firm|chilled|cold)\b/i, bad: /\b(not fresh|smell(s|ed)? (bad|off)|stale|warm|soft)\b/i, verdicts: ["great", "good", "poor"] },
  { name: "Cut", words: /\b(cut|cuts|piece|pieces|trimmed|trimming|neat|neatly|even|evenly|uneven|size|sized|thin|thick)\b/i, bad: /\b(uneven|unevenly|too (thin|thick|big|large|small)|thinner|bigger|larger|smaller|extra fat|gristle)\b/i, verdicts: ["even", "mostly even", "uneven"] },
  { name: "Delivery", words: /\b(deliver|delivered|delivery|on time|late|quick|quickly|packag\w*|packing)\b/i, bad: /\b(late|delay\w*|slow)\b/i, verdicts: ["on time", "mostly on time", "late"] },
  { name: "Value", words: /\b(price|priced|pricey|expensive|worth|fair|value|costly)\b/i, bad: /\b(pricey|expensive|costly|high)\b/i, verdicts: ["fair", "okay", "pricey"] },
  { name: "Cleaning", words: /\b(clean|cleaned|scaled|scaling)\b/i, bad: /\b(not clean|dirty|left)\b/i, verdicts: ["neat", "good", "poor"] },
  { name: "Bones", words: /\b(bone|bones|bony)\b/i, bad: /\b(lot of|many|more|small|extra)\b/i, verdicts: ["few", "some", "many"] },
];

const sentenceCount = (s: string) => s.split(/[.!?]+(?:\s|$)/).filter((x) => x.trim().length > 0).length;

/** The shape every summary must have: 2 to 3 sentences, 3 to 4 short tags written as "Theme: verdict". */
export function checkSummary(s: SummaryResult): string | null {
  const n = sentenceCount(s.summary);
  if (n < 2 || n > 3) return `summary has ${n} sentences`;
  if (s.summary.length > 450) return "summary is too long";
  if (/[<>]/.test(s.summary)) return "summary contains markup";
  if (s.tags.length < 3 || s.tags.length > 4) return `${s.tags.length} tags`;
  for (const t of s.tags) {
    if (!/^[^:<>]{2,18}:\s[^:<>]{2,20}$/.test(t)) return `tag "${t}" is not in the form Theme: verdict`;
  }
  return null;
}

export function ruleBasedSummary(reviews: SummaryReview[]): SummaryResult {
  const n = reviews.length;
  const avg = reviews.reduce((a, r) => a + r.rating, 0) / n;
  const happy = reviews.filter((r) => r.rating >= 4).length;

  // For each theme: how many reviews mention it, and how many of those are happy about it.
  const stats = THEMES.map((t) => {
    let mentions = 0;
    let good = 0;
    for (const r of reviews) {
      const text = r.text ?? "";
      if (!t.words.test(text)) continue;
      mentions++;
      if (r.rating >= 3 && !t.bad.test(text)) good++; // judged by what is said about this theme, not by the overall stars
    }
    return { t, mentions, share: mentions ? good / mentions : 0 };
  }).filter((x) => x.mentions >= 2);
  stats.sort((a, b) => b.mentions - a.mentions);

  const verdict = (x: (typeof stats)[number]) => (x.share >= 0.75 ? x.t.verdicts[0] : x.share >= 0.5 ? x.t.verdicts[1] : x.t.verdicts[2]);
  const tags = stats.slice(0, 4).map((x) => `${x.t.name}: ${verdict(x)}`);
  if (tags.length < 3) tags.push(`Rating: ${avg.toFixed(1)} of 5`);
  if (tags.length < 3) tags.push(`Reviews: ${n} total`);
  if (tags.length < 3) tags.push(`Happy: ${happy} of ${n}`);

  const praised = stats.filter((x) => x.share >= 0.75).slice(0, 2).map((x) => x.t.name.toLowerCase());
  const concerns = stats.filter((x) => x.share < 0.5).slice(0, 2).map((x) => x.t.name.toLowerCase());
  const s1 = `Customers rate this ${avg.toFixed(1)} out of 5 across ${n} reviews, and ${happy} of ${n} give it 4 or 5 stars.`;
  const s2 = praised.length ? `They most often praise the ${praised.join(" and ")}.` : "Reviewers have mixed views on the details.";
  const s3 = concerns.length ? `Some reviewers were less happy with the ${concerns.join(" and ")}.` : "";
  return { summary: [s1, s2, s3].filter(Boolean).join(" "), tags: tags.slice(0, 4) };
}
