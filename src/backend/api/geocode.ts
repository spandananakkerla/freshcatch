import { NextResponse } from "next/server";
import { getCurrentUser } from "@/backend/auth/session";
import { rateLimit } from "@/backend/security/rate-limit";
import { reverseGeocode } from "@/backend/services/geo";
import { geocodeSchema } from "@/backend/validation/location";

// Fills city and pincode in the address form from "Use my location". Unlike /api/location it never changes the store.
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please log in." }, { status: 401 });
  if (!rateLimit(`geo:${user.id}`, 20, 60_000)) return NextResponse.json({ error: "Too many lookups. Please wait a minute." }, { status: 429 });
  const parsed = geocodeSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid location." }, { status: 400 });
  try {
    const place = await reverseGeocode(parsed.data.lat, parsed.data.lng);
    return NextResponse.json({ ok: true, city: place.city, pincode: place.pincode });
  } catch {
    return NextResponse.json({ error: "We could not look up your address. Please type it in." }, { status: 503 });
  }
}
