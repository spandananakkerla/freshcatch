import { NextResponse } from "next/server";
import { z } from "zod";
import { adminApiGuard } from "@/backend/auth/admin";
import { adminFail, firstIssue } from "@/backend/api/admin/_http";
import { recordReceipt } from "@/backend/services/admin/receiving";

const schema = z.object({
  supplierId: z.number().int().positive().nullable(), productId: z.number().int().positive(),
  weighedG: z.number().int(), rejectedG: z.number().int(), tempC: z.number(),
  quality: z.enum(["OK", "BORDERLINE", "REJECTED"]), rejectReason: z.string().max(200).default(""), note: z.string().max(300).default(""),
  purchaseOrderLineId: z.number().int().positive().nullable().optional(),
  costPerKgPaise: z.number().int().min(0).max(1_000_000).optional(), origin: z.string().trim().max(80).optional(), landedTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
});

// Record a delivery that arrived at the store the admin is working in, with its quality check (admins with "receiving.record").
export async function POST(req: Request) {
  const g = await adminApiGuard({ permission: "receiving.record" });
  if (g instanceof NextResponse) return g;
  if (!g.ctx.current) return NextResponse.json({ error: "You are not assigned to any store." }, { status: 403 });
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: firstIssue(p.error.issues) }, { status: 400 });
  try { return NextResponse.json({ ok: true, ...(await recordReceipt(g.ctx.current.id, g.user, p.data)) }); } catch (e) { return adminFail(e, "goods received"); }
}
