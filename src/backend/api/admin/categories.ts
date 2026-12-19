import { NextResponse } from "next/server";
import { z } from "zod";
import { adminApiGuard } from "@/backend/auth/admin";
import { adminFail, firstIssue } from "@/backend/api/admin/_http";
import { updateCategory } from "@/backend/services/categories";

const schema = z.object({
  category: z.enum(["CHICKEN", "MUTTON", "FISH", "PRAWNS"], { error: "That category does not exist." }),
  sortOrder: z.number().int().min(1).max(99).optional(),
  blurb: z.string().max(90, "Keep the description to 90 characters.").nullable().optional(),
  imageId: z.number().int().positive().nullable().optional(),
});

// One category's photo, place in the row or description (admin only).
export async function PATCH(req: Request) {
  const g = await adminApiGuard({ permission: "categories.edit" });
  if (g instanceof NextResponse) return g;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: firstIssue(parsed.error.issues) }, { status: 400 });
  try {
    await updateCategory(parsed.data, g.user);
    return NextResponse.json({ ok: true });
  } catch (e) { return adminFail(e, "category"); }
}
