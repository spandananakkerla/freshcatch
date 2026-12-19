import { NextResponse } from "next/server";
import { z } from "zod";
import { rateLimit } from "@/backend/security/rate-limit";
import { ResetError, requestPasswordReset, resetPassword } from "@/backend/services/password-reset";

const ipOf = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";

/** Asks for a reset link. The answer is the same whether or not the email has an account, so nobody can find out who has one. */
export async function forgot(req: Request) {
  if (!rateLimit(`forgot:${ipOf(req)}`, 5, 60 * 60_000)) return NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 });
  const parsed = z.object({ email: z.string().trim().email().max(120) }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter the email address of your account." }, { status: 400 });
  try { await requestPasswordReset(parsed.data.email); } catch (e) { console.error(JSON.stringify({ level: "error", msg: "password reset request failed", err: e instanceof Error ? e.message : String(e) })); }
  return NextResponse.json({ ok: true });
}

export async function reset(req: Request) {
  if (!rateLimit(`reset:${ipOf(req)}`, 10, 60 * 60_000)) return NextResponse.json({ error: "Too many tries. Please try again later." }, { status: 429 });
  const parsed = z.object({ token: z.string().max(100), password: z.string().min(1).max(200) }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter a new password." }, { status: 400 });
  try { await resetPassword(parsed.data.token, parsed.data.password); return NextResponse.json({ ok: true }); } catch (e) {
    if (e instanceof ResetError) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error(JSON.stringify({ level: "error", msg: "password reset failed", err: e instanceof Error ? e.message : String(e) }));
    return NextResponse.json({ error: "Something went wrong. Nothing was changed." }, { status: 500 });
  }
}
