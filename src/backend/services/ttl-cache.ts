/**
 * Remembers one async result for a few seconds in server memory. For data that every page needs but that rarely
 * changes (the store list, the global theme), so a page does not repeat the same database round trip each time.
 * Call `clear()` after a change that must show at once.
 */
export function ttlCache<T>(ttlMs: number, load: () => Promise<T>) {
  let hit: { at: number; value: Promise<T> } | null = null;
  return {
    get(): Promise<T> {
      if (hit && Date.now() - hit.at < ttlMs) return hit.value;
      const value = load();
      hit = { at: Date.now(), value };
      value.catch(() => { if (hit?.value === value) hit = null; }); // never keep a failure
      return value;
    },
    clear() { hit = null; },
  };
}
