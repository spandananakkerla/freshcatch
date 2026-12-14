import { TRACKING_MODE } from "@/backend/config";
import { prisma } from "@/backend/db/client";
import { forwardGeocode, nearest, reverseGeocode } from "@/backend/services/geo";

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
  demoNote: string | null;
}

/**
 * Turns coordinates or a typed city / pincode into the nearest store. Demo mode serves every place with the nearest
 * demo store; live mode enforces the store's delivery radius (D-040). Nothing here is stored (D-027).
 */
export async function resolveLocation(input: { lat: number; lng: number } | { query: string }): Promise<ResolvedLocation> {
  let lat: number, lng: number;
  let place: { city: string | null; pincode: string | null } = { city: null, pincode: null };
  let lookupFailed = false;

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

  const stores = await prisma.darkStore.findMany({ where: { active: true } });
  const found = nearest(lat, lng, stores);
  if (!found) throw new LocationError("No stores available.", 503);

  const serviceable = TRACKING_MODE === "demo" || found.km <= found.store.serviceRadiusKm;
  return {
    ok: true,
    city: place.city,
    pincode: place.pincode,
    lookupFailed,
    serviceable,
    distanceKm: Math.round(found.km * 10) / 10,
    store: { id: found.store.id, name: found.store.name, city: found.store.city },
    demoNote: TRACKING_MODE === "demo" && found.km > found.store.serviceRadiusKm ? `Demo: served by our nearest demo store, ${found.store.name}.` : null,
  };
}
