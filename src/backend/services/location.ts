import { prisma } from "@/backend/db/client";
import { matchCity } from "@/shared/rules/city-match";
import { forwardGeocode, nearest, reverseGeocode } from "@/backend/services/geo";

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export class LocationError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export interface ResolvedLocation {
  ok: true;
  city: string | null;
  pincode: string | null;
  lookupFailed: boolean;
  serviceable: boolean;
  distanceKm: number;
  store: { id: number; name: string; city: string };
}

/**
 * Turns coordinates or a typed city / pincode into the nearest store. Demo mode serves every place with the nearest
 * demo store; live mode enforces the store's delivery radius (D-040). Nothing here is stored (D-027).
 */
export async function resolveLocation(input: { lat: number; lng: number } | { query: string }): Promise<ResolvedLocation> {
  let lat: number, lng: number;
  let place: { city: string | null; pincode: string | null } = { city: null, pincode: null };
  let lookupFailed = false;

  const stores = await prisma.darkStore.findMany({ where: { active: true } });

  // A store city (or a common spelling of it) is answered from our own data: instant and exact.
  const ownCity = "query" in input ? matchCity(input.query, stores.map((s) => s.city)) : null;
  if ("query" in input && ownCity) {
    const s = stores.find((x) => x.city === ownCity)!;
    return { ok: true, city: s.city, pincode: null, lookupFailed: false, serviceable: true, distanceKm: 0, store: { id: s.id, name: s.name, city: s.city } };
  }

  if ("query" in input) {
    let found;
    try {
      found = await forwardGeocode(input.query);
    } catch {
      throw new LocationError("The place search is not available right now. Please try again, or use your location.", 503);
    }
    if (!found) throw new LocationError("We could not find that place. Try a nearby city or a 6-digit pincode.", 404);
    ({ lat, lng } = found);
    place = { city: found.city, pincode: found.pincode };
  } else {
    ({ lat, lng } = input);
    // Best effort: a failed address lookup must not block store selection.
    try { place = await reverseGeocode(lat, lng); } catch { lookupFailed = true; }
  }

  const found = nearest(lat, lng, stores);
  if (!found) throw new LocationError("No stores available.", 503);

  // Inside a store's radius we deliver; outside it the user may still browse the nearest store (D-088).
  return {
    ok: true,
    city: place.city,
    pincode: place.pincode,
    lookupFailed,
    // Inside the radius, or the place is in the store's own city (a big city is wider than any single radius).
    serviceable: found.km <= found.store.serviceRadiusKm || (!!place.city && sameName(place.city, found.store.city)),
    distanceKm: Math.round(found.km),
    store: { id: found.store.id, name: found.store.name, city: found.store.city },
  };
}
