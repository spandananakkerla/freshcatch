import { NextResponse } from "next/server";
import { z } from "zod";
import { adminApiGuard } from "@/backend/auth/admin";
import { adminFail, firstIssue } from "@/backend/api/admin/_http";
import { createCategory, deleteCategory, updateCategory } from "@/backend/services/categories";

const key = z.string().regex(/^[A-Z][A-Z0-9_]{1,29}$/, "That category does not exist.");
const update = z.object({
  category: key,
  name: z.string().max(40).optional(),
  hsn: z.string().max(10).optional(),
  active: z.boolean().optional(),
  sortOrder: z.number().int().min(1).max(99).optional(),
  blurb: z.string().max(90, "Keep the description to 90 characters.").nullable().optional(),
  imageId: z.number().int().positive().nullable().optional(),
});
const create = z.object({ name: z.string().max(40), hsn: z.string().max(10), blurb: z.string().max(90, "Keep the description to 90 characters.").nullable().optional() });

// Add, change or delete a category (admins with "categories.edit"). A category with products is switched off instead of deleted (D-202).
export async function POST(req: Request) {
  const g = await adminApiGuard({ permission: "categories.edit" });
  if (g instanceof NextResponse) return g;
  const p = create.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: firstIssue(p.error.issues) }, { status: 400 });
  try { return NextResponse.json({ ok: true, key: await createCategory(p.data, g.user) }); } catch (e) { return adminFail(e, "category create"); }
}

export async function PATCH(req: Request) {
  const g = await adminApiGuard({ permission: "categories.edit" });
  if (g instanceof NextResponse) return g;
  const p = update.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: firstIssue(p.error.issues) }, { status: 400 });
  try { await updateCategory(p.data, g.user); return NextResponse.json({ ok: true }); } catch (e) { return adminFail(e, "category"); }
}

export async function DELETE(req: Request) {
  const g = await adminApiGuard({ permission: "categories.edit" });
  if (g instanceof NextResponse) return g;
  const p = z.object({ category: key }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: firstIssue(p.error.issues) }, { status: 400 });
  try { await deleteCategory(p.data.category, g.user); return NextResponse.json({ ok: true }); } catch (e) { return adminFail(e, "category delete"); }
}
