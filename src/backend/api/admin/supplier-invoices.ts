import { NextResponse } from "next/server";
import { z } from "zod";
import { adminApiGuard } from "@/backend/auth/admin";
import { adminFail, firstIssue } from "@/backend/api/admin/_http";
import { addInvoice, markInvoicePaid } from "@/backend/services/admin/payables";

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date.");
const create = z.object({ supplierId: z.number().int().positive(), number: z.string().max(60), invoiceDate: date, amountPaise: z.number().int(), gstPaise: z.number().int(), purchaseOrderId: z.number().int().positive().nullable().optional(), note: z.string().max(300).optional() });
const pay = z.object({ id: z.number().int().positive(), paidOn: date, ref: z.string().max(60).default("") });

// Record a supplier's invoice, or mark one paid (admins with "payables.manage"). A record only: no money moves.
export async function POST(req: Request) {
  const g = await adminApiGuard({ permission: "payables.manage" });
  if (g instanceof NextResponse) return g;
  if (!g.ctx.current) return NextResponse.json({ error: "You are not assigned to any store." }, { status: 403 });
  const p = create.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: firstIssue(p.error.issues) }, { status: 400 });
  try { return NextResponse.json({ ok: true, id: await addInvoice(g.ctx.current.id, g.user, p.data) }); } catch (e) { return adminFail(e, "invoice add"); }
}

export async function PATCH(req: Request) {
  const g = await adminApiGuard({ permission: "payables.manage" });
  if (g instanceof NextResponse) return g;
  if (!g.ctx.current) return NextResponse.json({ error: "You are not assigned to any store." }, { status: 403 });
  const p = pay.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: firstIssue(p.error.issues) }, { status: 400 });
  try { await markInvoicePaid(g.ctx.current.id, g.user, p.data.id, p.data.paidOn, p.data.ref); return NextResponse.json({ ok: true }); } catch (e) { return adminFail(e, "invoice paid"); }
}
