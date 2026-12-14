import { NextResponse } from "next/server";
import { STORE_COOKIE, STORE_COOKIE_MAX_AGE, findActiveStore } from "@/backend/services/store";
import { storeChoiceSchema } from "@/backend/validation/location";

export async function POST(req: Request) {
  const parsed = storeChoiceSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Choose a store." }, { status: 400 });
  const store = await findActiveStore(parsed.data.storeId);
  if (!store) return NextResponse.json({ error: "That store is not available." }, { status: 404 });
  const res = NextResponse.json({ ok: true, store: { id: store.id, name: store.name, city: store.city } });
  res.cookies.set(STORE_COOKIE, String(store.id), { path: "/", maxAge: STORE_COOKIE_MAX_AGE, sameSite: "lax" });
  return res;
}
