// Finding the dish a customer means (D-160): the words they typed are compared with the saved dishes, forgiving one wrong letter
// ("lolipop" finds "lollipop"). Pure code, so it can be tested.

const GENERIC = new Set([
  "recipe", "recipes", "receipe", "receipes", "recepie", "recepies", "recipie", "ideas", "idea", "how", "make", "cook", "cooking", "for", "and", "the", "some", "with", "can", "you", "want", "need",
  "tell", "about", "dish", "dishes", "prepare", "preparation", "give", "show", "please", "suggest", "tonight", "today", "what", "whats", "which", "any", "good", "best", "something", "anything", "dinner", "lunch", "now", "kaise", "banaye", "banao", "banane", "batao", "bataiye", "vidhi", "ki", "ka", "ke", "kya", "hai",
]);

export type DishCategory = "CHICKEN" | "MUTTON" | "FISH" | "PRAWNS";

const CATEGORY_OF_WORD: Record<string, DishCategory> = { chicken: "CHICKEN", mutton: "MUTTON", goat: "MUTTON", lamb: "MUTTON", fish: "FISH", prawn: "PRAWNS", prawns: "PRAWNS", shrimp: "PRAWNS" };
const GENERAL_MEAT_WORDS = new Set(["meat", "seafood"]);

/** The meaningful lower-case words of a text: no filler words ("recipe", "how", "make"), at least three letters. */
export function dishWords(text: string): string[] {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w.length >= 3 && !GENERIC.has(w));
}

export function categoryOf(words: string[]): DishCategory | null {
  for (const w of words) if (CATEGORY_OF_WORD[w]) return CATEGORY_OF_WORD[w];
  return null;
}

/** The words that name the dish itself, without the product word ("chicken tikka" gives ["tikka"]). */
export function specificWords(words: string[]): string[] {
  return words.filter((w) => !CATEGORY_OF_WORD[w] && !GENERAL_MEAT_WORDS.has(w));
}

export function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = tmp;
    }
  }
  return prev[b.length];
}

/** Two words are the same word when they are equal, or (for words of five or more letters) differ by one letter. */
export function sameWord(a: string, b: string): boolean {
  if (a === b) return true;
  if (a.length < 5 || b.length < 5) return false;
  return editDistance(a, b) <= 1;
}

export interface DishRow { key: string; title: string; category: string; aliases: string }

/**
 * The saved dish that best fits what the customer typed, or null. Every dish word they typed must be found in the dish's
 * name or aliases, and if they named a product (chicken, mutton, fish, prawns) the dish must be made from it.
 */
export function findDish<T extends DishRow>(query: string, rows: T[]): T | null {
  const words = dishWords(query);
  const wanted = specificWords(words);
  if (wanted.length === 0) return null;
  const cat = categoryOf(words);
  let best: { row: T; extra: number } | null = null;
  for (const row of rows) {
    if (cat && row.category !== cat) continue;
    const have = dishWords(`${row.key} ${row.title} ${row.aliases}`);
    if (!wanted.every((w) => have.some((h) => sameWord(w, h)))) continue;
    const extra = Math.max(0, specificWords(dishWords(row.key)).length - wanted.length); // the closest name wins: "chicken tikka" beats "chicken tikka masala"
    if (!best || extra < best.extra) best = { row, extra };
  }
  return best?.row ?? null;
}

/** The key a dish is saved under: its name in lower case, single spaces. */
export const dishKey = (title: string) => title.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
