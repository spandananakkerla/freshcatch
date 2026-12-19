import { NextResponse } from "next/server";
import { z } from "zod";
import { adminApiGuard, storeScope } from "@/backend/auth/admin";
import { adminFail } from "@/backend/api/admin/_http";
import { setTicketStatus, staffReply } from "@/backend/services/admin/support";

const replySchema = z.object({ body: z.string().max(5000) });
const statusSchema = z.object({ status: z.enum(["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"]) });

async function ticketId(ctx: { params: Promise<{ id: string }> }): Promise<number | null> {
  const id = Number((await ctx.params).id);
  return Number.isInteger(id) && id > 0 ? id : null;
}

/** A reply from the support team (admins only). */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const g = await adminApiGuard({ permission: "tickets.reply" });
  if (g instanceof NextResponse) return g;
  const id = await ticketId(ctx);
  if (!id) return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
  const parsed = replySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please write a reply." }, { status: 400 });
  try {
    await staffReply(id, parsed.data.body, g.user, storeScope(g.ctx));
    return NextResponse.json({ ok: true });
  } catch (e) { return adminFail(e, "ticket reply"); }
}

/** A new status for the ticket (admins only). */
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const g = await adminApiGuard({ permission: "tickets.reply" });
  if (g instanceof NextResponse) return g;
  const id = await ticketId(ctx);
  if (!id) return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
  const parsed = statusSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Choose a status." }, { status: 400 });
  try {
    await setTicketStatus(id, parsed.data.status, g.user, storeScope(g.ctx));
    return NextResponse.json({ ok: true });
  } catch (e) { return adminFail(e, "ticket status"); }
}
