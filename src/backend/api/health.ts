import { NextResponse } from "next/server";

// Liveness only. A DB check is added once the database is connected.
export function GET() {
  return NextResponse.json({ status: "ok", time: new Date().toISOString() });
}
