import { NextResponse } from "next/server";
import { z } from "zod";
import { adminApiGuard } from "@/backend/auth/admin";
import { adminFail, firstIssue } from "@/backend/api/admin/_http";
import { addMember, changeMember } from "@/backend/services/admin/team";

const stores = z.array(z.number().int().positive()).max(50);
const role = z.string().max(20, "Choose a role.");
const addSchema = z.object({ email: z.string().trim().email("Enter the account's email address").max(120), role, storeIds: stores });
const changeSchema = z.object({ userId: z.number().int().positive(), role: role.nullable(), storeIds: stores });

// Only people with the "team.manage" permission: add an admin from an existing account, give an admin another role or other stores,
// or remove admin access (role null).
export async function POST(req: Request) {
  const g = await adminApiGuard({ permission: "team.manage" });
  if (g instanceof NextResponse) return g;
  const parsed = addSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: firstIssue(parsed.error.issues) }, { status: 400 });
  try { await addMember({ ...g.user, isOwner: g.ctx.isOwner }, parsed.data); return NextResponse.json({ ok: true }); } catch (e) { return adminFail(e, "team add"); }
}

export async function PATCH(req: Request) {
  const g = await adminApiGuard({ permission: "team.manage" });
  if (g instanceof NextResponse) return g;
  const parsed = changeSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: firstIssue(parsed.error.issues) }, { status: 400 });
  try { await changeMember({ ...g.user, isOwner: g.ctx.isOwner }, parsed.data); return NextResponse.json({ ok: true }); } catch (e) { return adminFail(e, "team change"); }
}
