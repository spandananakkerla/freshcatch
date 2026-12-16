// Delivery area rule (D-088): the delivery ADDRESS decides whether a store can serve an order, not where the user lives.

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

/**
 * Is a delivery address inside a store's area? Yes when it is within the store's radius, or when its city is the
 * store's city (a big city is wider than any single radius). Same rule as the location dialog (D-094).
 */
export function addressInArea(input: { distanceKm: number | null; addressCity: string; storeCity: string; radiusKm: number }): boolean {
  if (input.distanceKm !== null && input.distanceKm <= input.radiusKm) return true;
  return norm(input.addressCity) === norm(input.storeCity);
}
