import { NextResponse } from "next/server";
import { z } from "zod";
import { adminApiGuard } from "@/backend/auth/admin";
import { adminFail, firstIssue } from "@/backend/api/admin/_http";
import { changePurchaseOrder, createPurchaseOrder } from "@/backend/services/admin/purchasing";

const create = z.object({ supplierId: z.number().int().positive(), expectedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(), note: z.string().max(300).optional(), lines: z.array(z.object({ productId: z.number().int().positive(), orderedG: z.number().int(), agreedCostPerKgPaise: z.number().int() })).max(30) });
const change = z.object({ id: z.number().int().positive(), action: z.enum(["cancel", "close"]) });

// Create a purchase order, or cancel or close one, for the store the admin is working in (admins with "purchasing.manage").
export async function POST(req: Request) {
  const g = await adminApiGuard({ permission: "purchasing.manage" });
  if (g instanceof NextResponse) return g;
  if (!g.ctx.current) return NextResponse.json({ error: "You are not assigned to any store." }, { status: 403 });
  const p = create.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: firstIssue(p.error.issues) }, { status: 400 });
  try { return NextResponse.json({ ok: true, id: await createPurchaseOrder(g.ctx.current.id, g.user, p.data) }); } catch (e) { return adminFail(e, "purchase order create"); }
}

export async function PATCH(req: Request) {
  const g = await adminApiGuard({ permission: "purchasing.manage" });
  if (g instanceof NextResponse) return g;
  if (!g.ctx.current) return NextResponse.json({ error: "You are not assigned to any store." }, { status: 403 });
  const p = change.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: firstIssue(p.error.issues) }, { status: 400 });
  try { await changePurchaseOrder(g.ctx.current.id, g.user, p.data.id, p.data.action); return NextResponse.json({ ok: true }); } catch (e) { return adminFail(e, "purchase order change"); }
}
