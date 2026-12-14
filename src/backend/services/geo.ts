export function haversineKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function nearest<T extends { lat: number; lng: number }>(lat: number, lng: number, stores: T[]) {
  let best: { store: T; km: number } | null = null;
  for (const store of stores) {
    const km = haversineKm(lat, lng, store.lat, store.lng);
    if (!best || km < best.km) best = { store, km };
  }
  return best;
}

export interface ReverseGeocode {
  city: string | null;
  pincode: string | null;
}

// Nominatim fair use (D-027): identify the app, at most ~1 request per second, cache results.
const cache = new Map<string, { at: number; value: ReverseGeocode }>();
let lastCall = 0;

export async function reverseGeocode(lat: number, lng: number): Promise<ReverseGeocode> {
  const key = `${lat.toFixed(3)},${lng.toFixed(3)}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 24 * 60 * 60_000) return hit.value;

  const wait = 1100 - (Date.now() - lastCall);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastCall = Date.now();

  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=16&lat=${lat}&lon=${lng}`;
  const res = await fetch(url, {
    headers: { "User-Agent": process.env.NOMINATIM_USER_AGENT ?? "FreshCatch-demo/0.1", "Accept-Language": "en" },
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) throw new Error(`Nominatim ${res.status}`);
  const data = (await res.json()) as { address?: Record<string, string> };
  const a = data.address ?? {};
  const value: ReverseGeocode = {
    city: a.city ?? a.town ?? a.village ?? a.state_district ?? a.county ?? null,
    pincode: a.postcode ?? null,
  };
  cache.set(key, { at: Date.now(), value });
  return value;
}

export interface ForwardGeocode extends ReverseGeocode {
  lat: number;
  lng: number;
}

const fwdCache = new Map<string, { at: number; value: ForwardGeocode | null }>();

/** Turn a typed city or 6-digit pincode into coordinates (India only). Same Nominatim fair-use rules as above. */
export async function forwardGeocode(query: string): Promise<ForwardGeocode | null> {
  const q = query.trim().toLowerCase();
  const hit = fwdCache.get(q);
  if (hit && Date.now() - hit.at < 24 * 60 * 60_000) return hit.value;

  const wait = 1100 - (Date.now() - lastCall);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastCall = Date.now();

  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&countrycodes=in&limit=1&q=${encodeURIComponent(query.trim())}`;
  const res = await fetch(url, {
    headers: { "User-Agent": process.env.NOMINATIM_USER_AGENT ?? "FreshCatch-demo/0.1", "Accept-Language": "en" },
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) throw new Error(`Nominatim ${res.status}`);
  const rows = (await res.json()) as { lat: string; lon: string; address?: Record<string, string> }[];
  const r = rows[0];
  const value: ForwardGeocode | null = r
    ? {
        lat: Number(r.lat),
        lng: Number(r.lon),
        city: r.address?.city ?? r.address?.town ?? r.address?.village ?? r.address?.state_district ?? r.address?.county ?? null,
        pincode: r.address?.postcode ?? null,
      }
    : null;
  fwdCache.set(q, { at: Date.now(), value });
  return value;
}
