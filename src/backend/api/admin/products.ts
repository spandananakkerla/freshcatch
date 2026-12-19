import { NextResponse } from "next/server";
import { adminApiGuard } from "@/backend/auth/admin";
import { adminFail, firstIssue } from "@/backend/api/admin/_http";
import { createProduct, updateProduct } from "@/backend/services/admin/catalogue";
import { productSchema } from "@/backend/validation/admin";

export async function POST(req: Request) {
  const g = await adminApiGuard({ permission: "products.edit" });
  if (g instanceof NextResponse) return g;
  const parsed = productSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: firstIssue(parsed.error.issues) }, { status: 400 });
  try {
    return NextResponse.json({ ok: true, ...(await createProduct(parsed.data, g.user.email)) });
  } catch (e) { return adminFail(e, "product create"); }
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const g = await adminApiGuard({ permission: "products.edit" });
  if (g instanceof NextResponse) return g;
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id)) return NextResponse.json({ error: "Product not found." }, { status: 404 });
  const parsed = productSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: firstIssue(parsed.error.issues) }, { status: 400 });
  try {
    await updateProduct(id, parsed.data, g.user.email);
    return NextResponse.json({ ok: true });
  } catch (e) { return adminFail(e, "product update"); }
}
