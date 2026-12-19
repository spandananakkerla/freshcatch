import { NextResponse } from "next/server";
import { z } from "zod";
import { adminApiGuard } from "@/backend/auth/admin";
import { adminFail, firstIssue } from "@/backend/api/admin/_http";
import { packOrder, startPacking } from "@/backend/services/admin/packing";

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("start"), orderId: z.number().int().positive() }),
  z.object({ action: z.literal("pack"), orderId: z.number().int().positive(), weights: z.array(z.object({ itemId: z.number().int().positive(), packedNetG: z.number().int() })).min(1).max(60) }),
]);

// Start packing an order, or save the weights and mark it packed (admins who may move orders: "orders.update").
export async function POST(req: Request) {
  const g = await adminApiGuard({ permission: "orders.update" });
  if (g instanceof NextResponse) return g;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: firstIssue(parsed.error.issues) }, { status: 400 });
  const stores = g.ctx.stores.map((s) => s.id);
  try {
    if (parsed.data.action === "start") { await startPacking(g.user, stores, parsed.data.orderId); return NextResponse.json({ ok: true }); }
    return NextResponse.json({ ok: true, ...(await packOrder(g.user, stores, parsed.data.orderId, parsed.data.weights)) });
  } catch (e) { return adminFail(e, "packing"); }
}
