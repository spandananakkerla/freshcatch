import { NextResponse } from "next/server";
import { adminApiGuard } from "@/backend/auth/admin";
import { adminFail } from "@/backend/api/admin/_http";
import { movementsCsv, stockCsv } from "@/backend/services/admin/stock-export";
import { can } from "@/shared/rules/permissions";
import { dayKey, istToday } from "@/shared/rules/time";

// A CSV download of the store the admin is working in: ?kind=stock (today's batches) or ?kind=movements (the last 30 days).
export async function GET(req: Request) {
  const g = await adminApiGuard({ permission: "stock.view" });
  if (g instanceof NextResponse) return g;
  if (!g.ctx.current) return NextResponse.json({ error: "You are not assigned to any store." }, { status: 403 });
  const kind = new URL(req.url).searchParams.get("kind");
  if (kind !== "stock" && kind !== "movements") return NextResponse.json({ error: "Choose stock or movements." }, { status: 400 });
  try {
    const body = kind === "stock" ? await stockCsv(g.ctx.current.id, can(g.ctx.permissions, "costs.view")) : await movementsCsv(g.ctx.current.id);
    const city = g.ctx.current.city.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    return new NextResponse(body, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="freshcatch-${kind}-${city}-${dayKey(istToday())}.csv"`, "Cache-Control": "no-store" } });
  } catch (e) { return adminFail(e, "stock export"); }
}
