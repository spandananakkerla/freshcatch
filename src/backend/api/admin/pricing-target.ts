import { NextResponse } from "next/server";
import { z } from "zod";
import { adminApiGuard } from "@/backend/auth/admin";
import { adminFail, firstIssue } from "@/backend/api/admin/_http";
import { setTargetMargin } from "@/backend/services/admin/procurement";

// The margin every selling price should reach, in percent (admins with "settings.edit").
export async function PATCH(req: Request) {
  const g = await adminApiGuard({ permission: "settings.edit" });
  if (g instanceof NextResponse) return g;
  const p = z.object({ pct: z.number() }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: firstIssue(p.error.issues) }, { status: 400 });
  try { await setTargetMargin(g.user, p.data.pct); return NextResponse.json({ ok: true }); } catch (e) { return adminFail(e, "target margin"); }
}
