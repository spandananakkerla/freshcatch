import { TRACKING_MODE } from "@/backend/config";
import { prisma } from "@/backend/db/client";
import { allocateScheduledOrders, scheduledDemand } from "@/backend/services/stock";
import { estimateCostPerKgPaise } from "@/shared/rules/cost";
import { landingClockFor } from "@/shared/rules/landing-times";
import { istToday } from "@/shared/rules/time";

// Demo mode only (D-041, D-042). In live mode stock is entered by the store's admin each day, never created here.
// Once per store per day: write off yesterday's unsold stock and create today's fresh batches from the store's daily target.

const doneToday = new Map<number, string>(); // storeId -> date already handled by this server process

export async function ensureTodayStock(store: { id: number; dailyStockTemplate: unknown }): Promise<void> {
  if (TRACKING_MODE !== "demo") return;
  const today = istToday();
  const dayKey = today.toISOString().slice(0, 10);
  if (doneToday.get(store.id) === dayKey) return;

  if (await prisma.storeDay.findUnique({ where: { darkStoreId_date: { darkStoreId: store.id, date: today } } })) {
    doneToday.set(store.id, dayKey);
    return;
  }

  try {
    await prisma.$transaction(
      async (tx) => {
        // The unique (store, date) row is the lock: a concurrent request fails here and does nothing.
        await tx.storeDay.create({ data: { darkStoreId: store.id, date: today } });

        // 1. Yesterday's unsold stock is written off (free = on hand minus what is reserved for orders still to deliver).
        const old = await tx.batch.findMany({ where: { darkStoreId: store.id, expiresOn: { lt: today } } });
        for (const b of old) {
          const free = b.onHandG - b.reservedG;
          if (free <= 0) continue;
          await tx.batch.update({ where: { id: b.id }, data: { onHandG: { decrement: free } } });
          await tx.stockMovement.create({ data: { batchId: b.id, type: "WASTE", grams: free, reason: `Unsold at end of ${b.expiresOn.toISOString().slice(0, 10)}` } });
        }

        // 2. Today's fresh batches, unless today's stock already exists (for example from the seed).
        const hasToday = (await tx.batch.count({ where: { darkStoreId: store.id, receivedOn: today } })) > 0;
        const template = (store.dailyStockTemplate ?? {}) as Record<string, number>;
        // Orders scheduled for today were placed yesterday: buy extra to cover them on top of the usual target (D-075).
        const demand = await scheduledDemand(tx, store.id, today);
        const products = hasToday ? [] : await tx.product.findMany({ where: { slug: { in: Object.keys(template) }, active: true }, select: { id: true, slug: true, usualLandingTime: true, cuts: { where: { active: true }, select: { pricePerKgPaise: true, yieldPercent: true } } } });
        const now = new Date();
        for (const p of products) {
          const base = template[p.slug];
          if (!base || base <= 0) continue;
          const grams = base + (demand.get(p.id) ?? 0);
          // Keep each product's origin from its latest earlier batch. The landing time of day is the product's own usual one, never copied from
          // yesterday: a first visit before the usual time makes today's stock land "now", and copying that would repeat it every day (D-176).
          const prev = await tx.batch.findFirst({ where: { darkStoreId: store.id, productId: p.id, receivedOn: { lt: today } }, orderBy: { receivedOn: "desc" } });
          const clock = landingClockFor(p);
          let landedAt = new Date(`${dayKey}T${clock}:00+05:30`);
          if (landedAt > now) landedAt = now; // it cannot have landed in the future
          const batch = await tx.batch.create({
            data: {
              darkStoreId: store.id,
              productId: p.id,
              receivedOn: today,
              expiresOn: today, // fresh stock expires at the end of the day (D-042)
              grossReceived: grams,
              onHandG: grams,
              supplier: "Demo supplier",
              lotCode: `DEMO-${dayKey}-${p.slug}`,
              origin: prev?.origin ?? null,
              landedAt,
              costPerKgPaise: estimateCostPerKgPaise(p.cuts), // a demo estimate, labelled as one (D-200)
              costEstimated: true,
            },
          });
          await tx.stockMovement.create({ data: { batchId: batch.id, type: "RECEIVE", grams, reason: (demand.get(p.id) ?? 0) > 0 ? `Demo: daily stock plus ${demand.get(p.id)} g for scheduled orders` : "Demo: daily stock" } });
        }

        // 3. Scheduled orders for today now take their stock.
        await allocateScheduledOrders(tx, store.id, today);
      },
      { timeout: 30_000 },
    );
  } catch (e) {
    // Another request already did today's rollover (unique violation) or the database is busy: either way, carry on.
    if (!(e instanceof Error && /Unique constraint|P2002/.test(e.message))) {
      console.error(JSON.stringify({ level: "error", msg: "daily rollover failed", storeId: store.id, err: e instanceof Error ? e.message : String(e) }));
      return;
    }
  }
  doneToday.set(store.id, dayKey);
}
