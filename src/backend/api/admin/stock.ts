import { NextResponse } from "next/server";
import { adminApiGuard } from "@/backend/auth/admin";
import { adminFail, firstIssue } from "@/backend/api/admin/_http";
import { adjustBatch, receiveStock } from "@/backend/services/admin/stock";
import { adjustStockSchema, receiveStockSchema } from "@/backend/validation/admin";

// Both calls act on the store the admin is currently working in, which is checked against their assignments.
export async function POST(req: Request) {
  const g = await adminApiGuard({ permission: "stock.adjust" });
  if (g instanceof NextResponse) return g;
  if (!g.ctx.current) return NextResponse.json({ error: "You are not assigned to any store." }, { status: 403 });
  const parsed = receiveStockSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: firstIssue(parsed.error.issues) }, { status: 400 });
  try {
    return NextResponse.json({ ok: true, ...(await receiveStock(g.ctx.current.id, parsed.data, g.user)) });
  } catch (e) { return adminFail(e, "stock receive"); }
}

export async function PATCH(req: Request) {
  const g = await adminApiGuard({ permission: "stock.adjust" });
  if (g instanceof NextResponse) return g;
  if (!g.ctx.current) return NextResponse.json({ error: "You are not assigned to any store." }, { status: 403 });
  const parsed = adjustStockSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: firstIssue(parsed.error.issues) }, { status: 400 });
  try {
    await adjustBatch(g.ctx.current.id, parsed.data, g.user);
    return NextResponse.json({ ok: true });
  } catch (e) { return adminFail(e, "stock adjust"); }
}
