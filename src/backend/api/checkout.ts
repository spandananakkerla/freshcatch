import { NextResponse } from "next/server";
import { getCurrentUser } from "@/backend/auth/session";
import { rateLimit } from "@/backend/security/rate-limit";
import { CheckoutError, placeOrder } from "@/backend/services/checkout";
import { getStoreChoice } from "@/backend/services/store";
import { checkoutSchema } from "@/backend/validation/checkout";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please log in to place an order." }, { status: 401 });
  if (!rateLimit(`checkout:${user.id}`, 10, 60_000)) return NextResponse.json({ error: "Too many attempts. Please wait a minute." }, { status: 429 });

  const { store } = await getStoreChoice();
  if (!store) return NextResponse.json({ error: "Choose your delivery location first.", code: "NO_STORE" }, { status: 400 });

  const parsed = checkoutSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return NextResponse.json({ error: first?.message && first.message !== "Invalid input" ? first.message : "Please check the details and try again.", code: "INVALID" }, { status: 400 });
  }

  try {
    const { orderId } = await placeOrder(user.id, store, parsed.data);
    return NextResponse.json({ ok: true, orderId });
  } catch (e) {
    if (e instanceof CheckoutError) return NextResponse.json({ error: e.message, code: e.code }, { status: e.status });
    console.error(JSON.stringify({ level: "error", msg: "checkout failed", userId: user.id, err: e instanceof Error ? e.message : String(e) }));
    return NextResponse.json({ error: "We could not place your order. You were not charged. Please try again.", code: "SERVER" }, { status: 500 });
  }
}
