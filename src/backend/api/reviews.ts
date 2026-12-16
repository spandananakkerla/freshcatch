import { NextResponse, after } from "next/server";
import { getCurrentUser } from "@/backend/auth/session";
import { rateLimit } from "@/backend/security/rate-limit";
import { aiSummaryEnabled, refreshSummary } from "@/backend/services/review-summary";
import { ReviewError, saveReview } from "@/backend/services/reviews";
import { checkReview } from "@/shared/rules/review";

export async function POST(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please log in to write a review." }, { status: 401 });
  if (!rateLimit(`review:${user.id}`, 10, 60_000)) return NextResponse.json({ error: "Too many attempts. Please wait a moment." }, { status: 429 });
  const body = (await req.json().catch(() => null)) as { rating?: unknown; text?: unknown } | null;
  const input = { rating: Number(body?.rating), text: typeof body?.text === "string" ? body.text : "" };
  const problems = checkReview(input);
  if (Object.keys(problems).length) return NextResponse.json({ error: Object.values(problems)[0], fieldErrors: problems }, { status: 400 });
  try {
    const { productId } = await saveReview(user.id, (await ctx.params).slug, input);
    // The summary must never make saving a review fail. The quick rule-based one is ready at once; the AI one,
    // when a key is set, replaces it a few seconds later, after the response has been sent.
    try { await refreshSummary(productId, { ai: false }); } catch (e) { console.error(JSON.stringify({ level: "error", msg: "summary refresh failed", err: e instanceof Error ? e.message : String(e) })); }
    if (aiSummaryEnabled()) after(() => refreshSummary(productId, { ai: true }).catch(() => undefined));
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof ReviewError) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error(JSON.stringify({ level: "error", msg: "review failed", err: e instanceof Error ? e.message : String(e) }));
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
