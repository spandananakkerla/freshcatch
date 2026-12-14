import { NextResponse } from "next/server";
import { AdminError } from "@/backend/services/admin/catalogue";

/** Turns an AdminError into a clean JSON error; anything else is logged and hidden behind a generic message. */
export function adminFail(e: unknown, what: string): NextResponse {
  if (e instanceof AdminError) return NextResponse.json({ error: e.message }, { status: e.status });
  console.error(JSON.stringify({ level: "error", msg: `admin ${what} failed`, err: e instanceof Error ? e.message : String(e) }));
  return NextResponse.json({ error: "Something went wrong. Nothing was changed." }, { status: 500 });
}

export function firstIssue(issues: { message: string }[]): string {
  const m = issues[0]?.message;
  return m && m !== "Invalid input" ? m : "Please check the details and try again.";
}
