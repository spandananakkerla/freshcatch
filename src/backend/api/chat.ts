import { NextResponse } from "next/server";
import { getCurrentUser } from "@/backend/auth/session";
import { ChatError, handleChat } from "@/backend/services/jinn/chat";
import { getStoreChoice } from "@/backend/services/store";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { message?: unknown; sessionId?: unknown } | null;
  if (typeof body?.message !== "string") return NextResponse.json({ error: "Please type a message." }, { status: 400 });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  try {
    const [user, choice] = await Promise.all([getCurrentUser(), getStoreChoice().catch(() => ({ store: null }))]);
    const out = await handleChat({
      user: user ? { id: user.id, name: user.name } : null,
      store: choice.store ? { id: choice.store.id, name: choice.store.name, dailyStockTemplate: choice.store.dailyStockTemplate } : null,
      sessionId: Number.isInteger(body.sessionId) ? (body.sessionId as number) : undefined,
      message: body.message,
      ip,
    });
    return NextResponse.json(out);
  } catch (e) {
    if (e instanceof ChatError) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error(JSON.stringify({ level: "error", msg: "chat failed", err: e instanceof Error ? e.message : String(e) }));
    return NextResponse.json({ error: "Something went wrong on my side. Please try again in a moment." }, { status: 500 });
  }
}
