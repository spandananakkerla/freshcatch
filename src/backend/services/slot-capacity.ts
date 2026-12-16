import { prisma } from "@/backend/db/client";
import { ttlCache } from "@/backend/services/ttl-cache";

// The global slot limit (D-108), remembered for a few seconds because every slot list needs it.
const globalCap = ttlCache(15_000, async () => {
  const s = await prisma.appSetting.findUnique({ where: { key: "slot_capacity_default" } });
  return typeof s?.value === "number" && s.value >= 1 ? s.value : null;
});
export const getGlobalSlotCapacity = () => globalCap.get();
export const forgetGlobalSlotCapacity = () => globalCap.clear();
