import { NextResponse } from "next/server";
import { adminApiGuard } from "@/backend/auth/admin";
import { adminFail } from "@/backend/api/admin/_http";
import { gstReport, paymentsLedger } from "@/backend/services/admin/finance";
import { toCsv } from "@/shared/rules/csv";
import { dayKey, istToday } from "@/shared/rules/time";

const rs = (paise: number) => (paise / 100).toFixed(2);
const ist = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).format(d).replace(",", "");

// CSV downloads for the accountant: ?kind=payments | gst | invoices, &days=7|30|90, &scope=all for every store of the admin (D-198).
export async function GET(req: Request) {
  const g = await adminApiGuard({ permission: "finance.view" });
  if (g instanceof NextResponse) return g;
  if (!g.ctx.current) return NextResponse.json({ error: "You are not assigned to any store." }, { status: 403 });
  const u = new URL(req.url), kind = u.searchParams.get("kind");
  const days = [7, 30, 90].includes(Number(u.searchParams.get("days"))) ? Number(u.searchParams.get("days")) : 30;
  const ids = u.searchParams.get("scope") === "all" ? g.ctx.stores.map((s) => s.id) : [g.ctx.current.id];
  try {
    let body: string;
    if (kind === "payments") {
      const { rows } = await paymentsLedger(ids, days, 20000);
      body = toCsv(["Time (IST)", "Payment", "Order", "Store", "Customer", "Method", "Provider", "Status", "Order status", "Amount (INR)", "Card last 4", "Reference"], rows.map((r) => [ist(r.at), r.paymentId, r.orderId, r.store, r.customer, r.method, r.provider, r.status, r.orderStatus, rs(r.amountPaise), r.last4, r.txnId]));
    } else if (kind === "gst") {
      const r = await gstReport(ids, days);
      body = toCsv(["HSN or SAC", "What", "GST rate %", "Taxable (INR)", "CGST (INR)", "SGST (INR)", "Total (INR)"], [...r.byCode.map((c) => [c.code, c.description, c.ratePercent, rs(c.taxablePaise), rs(c.cgstPaise), rs(c.sgstPaise), rs(c.totalPaise)]), ["Total", "", "", rs(r.totals.taxablePaise), rs(r.totals.cgstPaise), rs(r.totals.sgstPaise), rs(r.totals.totalPaise)]]);
    } else if (kind === "invoices") {
      const r = await gstReport(ids, days);
      body = toCsv(["Invoice (order)", "Delivery day", "Store", "Store GSTIN", "Customer", "Taxable (INR)", "CGST (INR)", "SGST (INR)", "Total (INR)"], r.invoices.map((i) => [i.orderId, dayKey(i.date), i.store, i.gstin, i.customer, rs(i.taxablePaise), rs(i.cgstPaise), rs(i.sgstPaise), rs(i.totalPaise)]));
    } else return NextResponse.json({ error: "Choose payments, gst or invoices." }, { status: 400 });
    return new NextResponse(body, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="freshcatch-${kind}-last-${days}-days-${dayKey(istToday())}.csv"`, "Cache-Control": "no-store" } });
  } catch (e) { return adminFail(e, "finance export"); }
}
