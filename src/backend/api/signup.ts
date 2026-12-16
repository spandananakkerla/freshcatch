import { NextResponse } from "next/server";
import { rateLimit } from "@/backend/security/rate-limit";
import { registerUser } from "@/backend/services/users";
import { signupSchema } from "@/backend/validation/auth";
import { checkSignup } from "@/shared/rules/signup";

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!rateLimit(`signup:${ip}`, 10, 60 * 60_000)) {
    return NextResponse.json({ error: "Too many sign-up attempts. Please try again later." }, { status: 429 });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  // The same checks the sign-up page runs, so the page and the server always agree (D-090, D-091).
  const b = (body ?? {}) as Record<string, unknown>;
  const problems = checkSignup({ name: String(b.name ?? ""), email: String(b.email ?? ""), password: String(b.password ?? "") });
  if (Object.keys(problems).length) {
    return NextResponse.json({ error: Object.values(problems)[0], fieldErrors: problems }, { status: 400 });
  }
  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return NextResponse.json({ error: Object.values(fieldErrors)[0] ?? "Please check your details.", fieldErrors }, { status: 400 });
  }
  const result = await registerUser(parsed.data);
  if (!result.ok) {
    return NextResponse.json(
      { error: "This email is already registered. Try logging in.", fieldErrors: { email: "This email is already registered. Try logging in." } },
      { status: 409 },
    );
  }
  return NextResponse.json({ ok: true }, { status: 201 });
}
