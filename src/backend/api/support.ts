import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/backend/auth/session";
import { rateLimit } from "@/backend/security/rate-limit";
import { SupportError, addCustomerComment } from "@/backend/services/support";

const schema = z.object({ body: z.string().max(5000) });

/** A customer adds a comment to one of their own tickets. */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please log in." }, { status: 401 });
  if (!rateLimit(`ticket-comment:${user.id}`, 10, 60_000)) return NextResponse.json({ error: "Too many messages. Please wait a moment." }, { status: 429 });
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id) || id < 1) return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please write a few words." }, { status: 400 });
  try {
    await addCustomerComment(user.id, id, parsed.data.body);
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof SupportError) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error(JSON.stringify({ level: "error", msg: "ticket comment failed", err: e instanceof Error ? e.message : String(e) }));
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
