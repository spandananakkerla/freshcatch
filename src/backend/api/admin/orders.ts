import { NextResponse } from "next/server";
import { adminApiGuard } from "@/backend/auth/admin";
import { adminFail, firstIssue } from "@/backend/api/admin/_http";
import { setOrderStatus } from "@/backend/services/admin/orders";
import { orderStatusSchema } from "@/backend/validation/admin";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const g = await adminApiGuard();
  if (g instanceof NextResponse) return g;
  if (!g.ctx.current) return NextResponse.json({ error: "You are not assigned to any store." }, { status: 403 });
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id)) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  const parsed = orderStatusSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: firstIssue(parsed.error.issues) }, { status: 400 });
  try {
    await setOrderStatus(g.ctx.stores.map((s) => s.id), id, parsed.data.status, parsed.data.note, g.user);
    return NextResponse.json({ ok: true });
  } catch (e) { return adminFail(e, "order status"); }
}
