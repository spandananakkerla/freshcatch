import { NextResponse } from "next/server";
import { rateLimit } from "@/backend/security/rate-limit";
import { planCooking } from "@/backend/services/cooking";
import { getStoreChoice } from "@/backend/services/store";

// "What are you cooking tonight?" (D-169). Anyone can ask; adding to the cart still needs a login, through the cart API.
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { dish?: unknown } | null;
  const dish = typeof body?.dish === "string" ? body.dish.trim() : "";
  if (dish.length < 3 || dish.length > 80) return NextResponse.json({ error: "Please type a dish, for example chicken curry." }, { status: 400 });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!rateLimit(`cooking-min:${ip}`, 8, 60_000) || !rateLimit(`cooking-day:${ip}`, 60, 86_400_000)) return NextResponse.json({ error: "Please wait a little and try again." }, { status: 429 });
  try {
    const { store } = await getStoreChoice();
    if (!store) return NextResponse.json({ error: "Please set your location first, so I can use your store's stock and prices." }, { status: 400 });
    return NextResponse.json(await planCooking(dish, { id: store.id, dailyStockTemplate: store.dailyStockTemplate }));
  } catch (e) {
    console.error(JSON.stringify({ level: "error", msg: "cooking failed", err: e instanceof Error ? e.message : String(e) }));
    return NextResponse.json({ error: "Something went wrong. Please try again in a moment." }, { status: 500 });
  }
}
