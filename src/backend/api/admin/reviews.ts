import { NextResponse } from "next/server";
import { z } from "zod";
import { adminApiGuard } from "@/backend/auth/admin";
import { adminFail, firstIssue } from "@/backend/api/admin/_http";
import { setReviewHidden } from "@/backend/services/admin/reviews";

const schema = z.object({ id: z.number().int().positive(), hidden: z.boolean(), reason: z.string().max(200).optional() });

// Hide or show one review (admins with "reviews.moderate").
export async function PATCH(req: Request) {
  const g = await adminApiGuard({ permission: "reviews.moderate" });
  if (g instanceof NextResponse) return g;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: firstIssue(parsed.error.issues) }, { status: 400 });
  try { await setReviewHidden(g.user, parsed.data); return NextResponse.json({ ok: true }); } catch (e) { return adminFail(e, "review moderation"); }
}
