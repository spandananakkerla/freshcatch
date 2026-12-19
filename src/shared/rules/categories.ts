// Rules for product categories an admin can add and edit (D-202). Pure code.

/** The permanent key of a category, made from its name: "Farm Eggs" becomes FARM_EGGS. The key never changes when the name does. */
export function categoryKeyFromName(name: string): string {
  return name.trim().toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 30);
}

export const isCategoryKey = (v: string | null | undefined): v is string => !!v && /^[A-Z][A-Z0-9_]{1,29}$/.test(v);

/** Why this category cannot be saved, in plain words, or null. `taken` are the other categories' names and keys. */
export function categoryProblem(c: { name: string; hsn: string; blurb?: string | null }, taken: { names: readonly string[]; keys: readonly string[] }, isNew: boolean): string | null {
  const name = c.name.trim();
  if (name.length < 2 || name.length > 30) return "Give the category a name of 2 to 30 characters.";
  const key = categoryKeyFromName(name);
  if (!isCategoryKey(key)) return "The name needs at least two letters or numbers, starting with a letter.";
  if (taken.names.some((n) => n.toLowerCase() === name.toLowerCase())) return "A category with that name already exists.";
  if (isNew && taken.keys.includes(key)) return "A category with a very similar name already exists.";
  if (!/^\d{4,8}$/.test(c.hsn.trim())) return "The GST code (HSN) is 4 to 8 digits, for example 0207 for chicken.";
  if (c.blurb && c.blurb.length > 90) return "Keep the description to 90 characters.";
  return null;
}
