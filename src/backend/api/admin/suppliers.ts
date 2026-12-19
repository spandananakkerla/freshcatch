import { NextResponse } from "next/server";
import { z } from "zod";
import { adminApiGuard } from "@/backend/auth/admin";
import { adminFail, firstIssue } from "@/backend/api/admin/_http";
import { saveSupplier } from "@/backend/services/admin/suppliers";

const body = { name: z.string().max(80), phone: z.string().max(30).optional(), city: z.string().max(80).optional(), gstin: z.string().max(20).optional(), supplies: z.string().max(200).optional(), paymentTermsDays: z.number().int(), notes: z.string().max(400).optional(), active: z.boolean() };
const create = z.object(body), update = z.object({ id: z.number().int().positive(), ...body });

// Add or change a supplier (admins with "suppliers.manage"). A supplier is never deleted: it is switched off, so old receipts keep their name.
export async function POST(req: Request) {
  const g = await adminApiGuard({ permission: "suppliers.manage" });
  if (g instanceof NextResponse) return g;
  const p = create.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: firstIssue(p.error.issues) }, { status: 400 });
  try { return NextResponse.json({ ok: true, id: await saveSupplier(g.user, null, p.data) }); } catch (e) { return adminFail(e, "supplier create"); }
}

export async function PATCH(req: Request) {
  const g = await adminApiGuard({ permission: "suppliers.manage" });
  if (g instanceof NextResponse) return g;
  const p = update.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: firstIssue(p.error.issues) }, { status: 400 });
  try { await saveSupplier(g.user, p.data.id, p.data); return NextResponse.json({ ok: true }); } catch (e) { return adminFail(e, "supplier update"); }
}
