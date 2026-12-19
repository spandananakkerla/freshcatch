import { NextResponse } from "next/server";
import { z } from "zod";
import { adminApiGuard } from "@/backend/auth/admin";
import { adminFail, firstIssue } from "@/backend/api/admin/_http";
import { addMember, changeMember, checkActorPassword, setMemberActive } from "@/backend/services/admin/team";

const stores = z.array(z.number().int().positive()).max(50);
const role = z.string().max(20, "Choose a role.");
const password = z.string().min(1, "Enter your password to confirm.").max(200);
const addSchema = z.object({ email: z.string().trim().email("Enter the account's email address").max(120), role, storeIds: stores, password });
// Either give a role and stores (role null removes admin access), or switch access on or off with `active`.
const changeSchema = z.object({ userId: z.number().int().positive(), role: role.nullable().optional(), storeIds: stores.optional(), active: z.boolean().optional(), password })
  .refine((v) => v.active !== undefined || v.role !== undefined, "Nothing to change.");

// Only people with the "team.manage" permission, and only after they type their own password again (D-192).
export async function POST(req: Request) {
  const g = await adminApiGuard({ permission: "team.manage" });
  if (g instanceof NextResponse) return g;
  const parsed = addSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: firstIssue(parsed.error.issues) }, { status: 400 });
  try { await checkActorPassword(g.user.id, parsed.data.password); await addMember({ ...g.user, isOwner: g.ctx.isOwner }, parsed.data); return NextResponse.json({ ok: true }); } catch (e) { return adminFail(e, "team add"); }
}

export async function PATCH(req: Request) {
  const g = await adminApiGuard({ permission: "team.manage" });
  if (g instanceof NextResponse) return g;
  const parsed = changeSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: firstIssue(parsed.error.issues) }, { status: 400 });
  const actor = { ...g.user, isOwner: g.ctx.isOwner };
  try {
    await checkActorPassword(g.user.id, parsed.data.password);
    if (parsed.data.active !== undefined) await setMemberActive(actor, { userId: parsed.data.userId, active: parsed.data.active });
    else await changeMember(actor, { userId: parsed.data.userId, role: parsed.data.role ?? null, storeIds: parsed.data.storeIds ?? [] });
    return NextResponse.json({ ok: true });
  } catch (e) { return adminFail(e, "team change"); }
}
