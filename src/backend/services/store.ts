import { cookies } from "next/headers";
import { cache } from "react";
import { TRACKING_MODE } from "@/backend/config";
import { prisma } from "@/backend/db/client";
import { ensureTodayStock } from "@/backend/services/rollover";
import { ttlCache } from "@/backend/services/ttl-cache";

export const STORE_COOKIE = "fc_store";
export const STORE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // the choice is remembered for a year, also after log out

// The store list is needed by every page and changes rarely: remember it for a few seconds.
const storeList = ttlCache(15_000, () => prisma.darkStore.findMany({ where: { active: true }, orderBy: { id: "asc" } }));
export const listStores = () => storeList.get();
/** Call after an admin changes a store so the change shows at once. */
export const forgetStoreList = () => storeList.clear();

export type StoreInfo = Awaited<ReturnType<typeof listStores>>[number];

/**
 * The visitor's location choice. `store` is null until a location is set: there is no silent default,
 * because stock, slots and delivery depend on the store (location-first, D-028).
 */
export const getStoreChoice = cache(async () => {
  const [stores, jar] = await Promise.all([listStores(), cookies()]);
  const id = Number(jar.get(STORE_COOKIE)?.value);
  const store = stores.find((s) => s.id === id) ?? null;
  if (store) await ensureTodayStock(store); // demo mode: yesterday's stock is written off and today's is created on the first visit of the day
  return { store, stores, isSet: store !== null };
});

export const IS_DEMO = TRACKING_MODE === "demo";

export async function findActiveStore(id: number) {
  return prisma.darkStore.findFirst({ where: { id, active: true } });
}
