import { NextResponse } from "next/server";
import { ADMIN_STORE_COOKIE, adminApiGuard } from "@/backend/auth/admin";
import { adminStoreSchema } from "@/backend/validation/admin";

/** Switches the store the admin is working in. Only stores they are assigned to are accepted. */
export async function POST(req: Request) {
  const g = await adminApiGuard();
  if (g instanceof NextResponse) return g;
  const parsed = adminStoreSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success || !g.ctx.stores.some((s) => s.id === parsed.data.storeId)) return NextResponse.json({ error: "You cannot manage that store." }, { status: 403 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_STORE_COOKIE, String(parsed.data.storeId), { path: "/", httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 30 });
  return res;
}
