// How many orders one delivery slot takes (D-064, D-108). The most specific setting wins:
// the slot's own limit, then the store's, then the global default, then 10 (the contest's number).

export const BUILT_IN_SLOT_CAPACITY = 10;
export const SLOT_CAPACITY_MIN = 1;
export const SLOT_CAPACITY_MAX = 200;

export type CapacitySource = "slot" | "store" | "global" | "built-in";

export function resolveCapacity(slot: number | null | undefined, store: number | null | undefined, global: number | null | undefined): { value: number; source: CapacitySource } {
  if (slot) return { value: slot, source: "slot" };
  if (store) return { value: store, source: "store" };
  if (global) return { value: global, source: "global" };
  return { value: BUILT_IN_SLOT_CAPACITY, source: "built-in" };
}

export const SOURCE_LABEL: Record<CapacitySource, string> = { slot: "this slot's own limit", store: "the store's limit", global: "the limit for all stores", "built-in": "the built-in default" };

/** Why this limit cannot be used, in plain words, or null. */
export function capacityProblem(n: number): string | null {
  if (!Number.isInteger(n) || n < SLOT_CAPACITY_MIN || n > SLOT_CAPACITY_MAX) return `Use a whole number from ${SLOT_CAPACITY_MIN} to ${SLOT_CAPACITY_MAX}.`;
  return null;
}
