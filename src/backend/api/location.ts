import { NextResponse } from "next/server";
import { rateLimit } from "@/backend/security/rate-limit";
import { LocationError, resolveLocation } from "@/backend/services/location";
import { STORE_COOKIE, STORE_COOKIE_MAX_AGE } from "@/backend/services/store";
import { locationSchema } from "@/backend/validation/location";

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!rateLimit(`loc:${ip}`, 20, 60_000)) return NextResponse.json({ error: "Too many location lookups. Please wait a minute." }, { status: 429 });
  const parsed = locationSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter a city or a 6-digit pincode." }, { status: 400 });

  try {
    const { browse, ...where } = parsed.data;
    const body = await resolveLocation(where);
    const res = NextResponse.json(body);
    if (body.serviceable || browse) res.cookies.set(STORE_COOKIE, String(body.store.id), { path: "/", maxAge: STORE_COOKIE_MAX_AGE, sameSite: "lax" });
    return res;
  } catch (e) {
    if (e instanceof LocationError) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  }
}
