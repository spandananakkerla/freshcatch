import { NextResponse } from "next/server";
import { z } from "zod";
import { adminApiGuard } from "@/backend/auth/admin";
import { adminFail, firstIssue } from "@/backend/api/admin/_http";
import { checkActorPassword, createRole, deleteRole, updateRole } from "@/backend/services/admin/team";

const password = z.string().min(1, "Enter your password to confirm.").max(200);
const body = { name: z.string().max(60, "Keep the name to 40 characters."), description: z.string().max(200).default(""), permissions: z.array(z.string().max(40)).max(60), password };
const createSchema = z.object(body);
const updateSchema = z.object({ id: z.number().int().positive(), ...body });
const deleteSchema = z.object({ id: z.number().int().positive(), password });

// Roles made in the portal, for people with the "team.manage" permission, who confirm with their own password (D-192).
// The built-in roles are in code and cannot be changed here.
export async function POST(req: Request) {
  const g = await adminApiGuard({ permission: "team.manage" });
  if (g instanceof NextResponse) return g;
  const parsed = createSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: firstIssue(parsed.error.issues) }, { status: 400 });
  try { await checkActorPassword(g.user.id, parsed.data.password); return NextResponse.json({ ok: true, id: await createRole({ ...g.user, isOwner: g.ctx.isOwner }, parsed.data) }); } catch (e) { return adminFail(e, "role create"); }
}

export async function PATCH(req: Request) {
  const g = await adminApiGuard({ permission: "team.manage" });
  if (g instanceof NextResponse) return g;
  const parsed = updateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: firstIssue(parsed.error.issues) }, { status: 400 });
  try { await checkActorPassword(g.user.id, parsed.data.password); await updateRole({ ...g.user, isOwner: g.ctx.isOwner }, parsed.data); return NextResponse.json({ ok: true }); } catch (e) { return adminFail(e, "role update"); }
}

export async function DELETE(req: Request) {
  const g = await adminApiGuard({ permission: "team.manage" });
  if (g instanceof NextResponse) return g;
  const parsed = deleteSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: firstIssue(parsed.error.issues) }, { status: 400 });
  try { await checkActorPassword(g.user.id, parsed.data.password); await deleteRole({ ...g.user, isOwner: g.ctx.isOwner }, parsed.data.id); return NextResponse.json({ ok: true }); } catch (e) { return adminFail(e, "role delete"); }
}
