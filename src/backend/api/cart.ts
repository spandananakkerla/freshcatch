import { NextResponse } from "next/server";
import { getCurrentUser } from "@/backend/auth/session";
import { rateLimit } from "@/backend/security/rate-limit";
import { CartError, addItem, removeItem, updateItem } from "@/backend/services/cart";
import { addToCartSchema, removeCartItemSchema, updateCartItemSchema } from "@/backend/validation/cart";

async function userOr401() {
  const user = await getCurrentUser();
  if (!user) return { error: NextResponse.json({ error: "Please log in to use your cart." }, { status: 401 }) } as const;
  if (!rateLimit(`cart:${user.id}`, 60, 60_000)) return { error: NextResponse.json({ error: "Too many cart changes. Please wait a moment." }, { status: 429 }) } as const;
  return { user } as const;
}

function fail(e: unknown) {
  if (e instanceof CartError) return NextResponse.json({ error: e.message }, { status: e.status });
  console.error(JSON.stringify({ level: "error", msg: "cart failed", err: e instanceof Error ? e.message : String(e) }));
  return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}

// The cart is saved per user in the database (contest requirement 5). Ownership is always checked in the service.
export async function POST(req: Request) {
  const a = await userOr401();
  if ("error" in a) return a.error;
  const parsed = addToCartSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "That item could not be added.", detail: parsed.error.issues[0]?.message }, { status: 400 });
  try {
    return NextResponse.json({ ok: true, count: await addItem(a.user.id, parsed.data) });
  } catch (e) {
    return fail(e);
  }
}

export async function PATCH(req: Request) {
  const a = await userOr401();
  if ("error" in a) return a.error;
  const parsed = updateCartItemSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "That change is not valid." }, { status: 400 });
  try {
    await updateItem(a.user.id, parsed.data);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return fail(e);
  }
}

export async function DELETE(req: Request) {
  const a = await userOr401();
  if ("error" in a) return a.error;
  const parsed = removeCartItemSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "That change is not valid." }, { status: 400 });
  try {
    await removeItem(a.user.id, parsed.data.itemId);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
