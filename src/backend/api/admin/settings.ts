import { NextResponse } from "next/server";
import { adminApiGuard } from "@/backend/auth/admin";
import { adminFail, firstIssue } from "@/backend/api/admin/_http";
import { saveSettings } from "@/backend/services/admin/settings";
import { settingsSchema } from "@/backend/validation/admin";

// Slots and settings of the store the admin is working in, plus the global ones (D-108).
export async function PATCH(req: Request) {
  const g = await adminApiGuard({ permission: "settings.edit" });
  if (g instanceof NextResponse) return g;
  if (!g.ctx.current) return NextResponse.json({ error: "You are not assigned to any store." }, { status: 403 });
  const parsed = settingsSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: firstIssue(parsed.error.issues) }, { status: 400 });
  try {
    await saveSettings(g.ctx.current.id, parsed.data, g.user);
    return NextResponse.json({ ok: true });
  } catch (e) { return adminFail(e, "settings"); }
}
