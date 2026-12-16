import { NextResponse } from "next/server";
import { rateLimit } from "@/backend/security/rate-limit";
import { recipesForCut } from "@/backend/services/recipes";

export async function GET(req: Request, ctx: { params: Promise<{ cutId: string }> }) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!rateLimit(`recipes:${ip}`, 30, 60_000)) return NextResponse.json({ error: "Too many requests. Please wait a moment." }, { status: 429 });
  const id = Number((await ctx.params).cutId);
  if (!Number.isInteger(id) || id < 1) return NextResponse.json({ error: "Not found." }, { status: 404 });
  const out = await recipesForCut(id).catch(() => null);
  if (!out) return NextResponse.json({ error: "Not found." }, { status: 404 });
  return NextResponse.json(out);
}
