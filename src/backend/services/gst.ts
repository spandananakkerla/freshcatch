import { prisma } from "@/backend/db/client";
import { ttlCache } from "@/backend/services/ttl-cache";
import { DEFAULT_GST_FEES_PERCENT, DEFAULT_GST_ITEMS_PERCENT } from "@/shared/rules/gst";

// The GST rates in force (D-110), remembered for a few seconds. Each order keeps the rates it was placed under.
const rates = ttlCache(15_000, async () => {
  const rows = await prisma.appSetting.findMany({ where: { key: { in: ["gst_items_percent", "gst_fees_percent"] } } });
  const get = (k: string, d: number) => { const v = rows.find((r) => r.key === k)?.value; return typeof v === "number" && v >= 0 && v <= 40 ? v : d; };
  return { itemsPercent: get("gst_items_percent", DEFAULT_GST_ITEMS_PERCENT), feesPercent: get("gst_fees_percent", DEFAULT_GST_FEES_PERCENT) };
});
export const getGstRates = () => rates.get();
export const forgetGstRates = () => rates.clear();
