import { NextResponse } from "next/server";
import { getCurrentUser } from "@/backend/auth/session";
import { rateLimit } from "@/backend/security/rate-limit";
import { CancelError, cancelOrderForUser } from "@/backend/services/customer-cancel";
import { z } from "zod";

const bodySchema = z.object({ reason: z.string().max(60), detail: z.string().max(120).default("") });

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please log in to cancel an order." }, { status: 401 });
  if (!rateLimit(`cancel:${user.id}`, 10, 60_000)) return NextResponse.json({ error: "Too many attempts. Please wait a moment." }, { status: 429 });
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id)) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please choose a reason for cancelling." }, { status: 400 });
  try {
    await cancelOrderForUser({ id: user.id, email: user.email }, id, parsed.data.reason, parsed.data.detail);
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof CancelError) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error(JSON.stringify({ level: "error", msg: "customer cancel failed", err: e instanceof Error ? e.message : String(e) }));
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
