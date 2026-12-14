import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { istToday } from "../src/shared/rules/time";
import { faqs, landing, products, settings, slots, stores } from "./seed-data";

const connectionString = process.env.DATABASE_URL;
if (!connectionString || connectionString.includes("USER:PASSWORD")) {
  console.error("DATABASE_URL is missing or still the placeholder. Add your Neon connection string to .env first.");
  process.exit(1);
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL ?? "admin@freshcatch.test";
const CUSTOMER_EMAIL = process.env.SEED_CUSTOMER_EMAIL ?? "customer@freshcatch.test";
// Public demo credentials for fictional accounts. Override with env vars for any shared deployment.
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD ?? "FreshCatch-Admin-1";
const CUSTOMER_PASSWORD = process.env.SEED_CUSTOMER_PASSWORD ?? "FreshCatch-Customer-1";

const rupeesToPaise = (r: number) => Math.round(r * 100);

async function main() {
  const existing = await prisma.user.count();
  if (existing > 0 && !process.argv.includes("--force")) {
    console.error("Database already has users. Run `npm run db:reset` for a clean start, or pass --force to add missing data.");
    process.exit(1);
  }

  const today = istToday();

  // Settings
  for (const [key, value] of Object.entries(settings)) {
    await prisma.appSetting.upsert({
      where: { key },
      update: { value: value as never },
      create: { key, value: value as never },
    });
  }

  // Users
  const [adminHash, customerHash] = await Promise.all([bcrypt.hash(ADMIN_PASSWORD, 10), bcrypt.hash(CUSTOMER_PASSWORD, 10)]);
  await prisma.user.upsert({
    where: { email: ADMIN_EMAIL },
    update: {},
    create: { name: "FreshCatch Admin", email: ADMIN_EMAIL, passwordHash: adminHash, role: "ADMIN" },
  });
  const customer = await prisma.user.upsert({
    where: { email: CUSTOMER_EMAIL },
    update: {},
    create: { name: "Demo Customer", email: CUSTOMER_EMAIL, phone: "9000000000", passwordHash: customerHash, role: "CUSTOMER" },
  });

  // Products, tags, cuts
  const productIds = new Map<string, number>();
  for (const p of products) {
    const row = await prisma.product.upsert({
      where: { slug: p.slug },
      update: {},
      create: {
        slug: p.slug,
        name: p.name,
        category: p.category,
        description: p.description,
        imageAlt: p.imageAlt,
        imageUrl: null, // photos are added later with CREDITS.md; the UI shows a neutral placeholder
        tags: { create: p.tags.map((tag) => ({ tag })) },
        cuts: {
          create: p.cuts.map((c) => ({
            cut: c.cut,
            pricePerKgPaise: rupeesToPaise(c.rupeesPerKg),
            yieldPercent: c.yieldPercent,
            servesPer500gMin: c.servesMin,
            servesPer500gMax: c.servesMax,
            piecesPer500gApprox: c.pieces ?? null,
          })),
        },
      },
    });
    productIds.set(p.slug, row.id);
  }

  // Stores, slot templates, today's batches
  const template = Object.fromEntries(products.map((p) => [p.slug, p.dailyStockKg * 1000]));
  for (const s of stores) {
    const name = `FreshCatch - ${s.city}`;
    let store = await prisma.darkStore.findFirst({ where: { name } });
    if (!store) {
      store = await prisma.darkStore.create({
        data: {
          name,
          city: s.city,
          address: `Demo store, ${s.area}, ${s.city} (fictional address)`,
          lat: s.lat,
          lng: s.lng,
          dailyStockTemplate: template,
          slotTemplates: {
            create: slots.map((sl) => ({ startTime: sl.start, endTime: sl.end, cutoffMinutes: 120, capacity: 10 })),
          },
        },
      });
    }

    const hasBatches = await prisma.batch.count({ where: { darkStoreId: store.id, receivedOn: today } });
    if (hasBatches === 0) {
      for (const p of products) {
        const grams = p.dailyStockKg * 1000;
        const batch = await prisma.batch.create({
          data: {
            darkStoreId: store.id,
            productId: productIds.get(p.slug)!,
            receivedOn: today,
            expiresOn: today, // fresh stock expires end of day (D-042)
            grossReceived: grams,
            onHandG: grams,
            supplier: "Demo supplier",
            lotCode: `DEMO-${today.toISOString().slice(0, 10)}-${p.slug}`,
            origin: landing[p.slug]?.origin ?? null,
            landedAt: landing[p.slug] ? new Date(`${today.toISOString().slice(0, 10)}T${landing[p.slug].landed}:00+05:30`) : null,
          },
        });
        await prisma.stockMovement.create({
          data: { batchId: batch.id, type: "RECEIVE", grams, reason: "Seed: daily stock" },
        });
      }
    }
  }

  // Demo customer's saved address in Hyderabad
  const hasAddress = await prisma.address.count({ where: { userId: customer.id } });
  if (hasAddress === 0) {
    await prisma.address.create({
      data: {
        userId: customer.id,
        label: "Home",
        line1: "Flat 101, Demo Apartments (fictional)",
        area: "Kondapur",
        city: "Hyderabad",
        pincode: "500084",
        lat: 17.4615,
        lng: 78.3645,
        isDefault: true,
      },
    });
  }

  // FAQs
  if ((await prisma.faqItem.count()) === 0) {
    await prisma.faqItem.createMany({
      data: faqs.map((f, i) => ({ category: f.category, question: f.question, answer: f.answer, sortOrder: i })),
    });
  }

  // The seeded admin manages every seeded store (D-061); more admins are assigned by an existing admin.
  const adminUser = await prisma.user.findUniqueOrThrow({ where: { email: ADMIN_EMAIL } });
  for (const st of await prisma.darkStore.findMany({ select: { id: true } })) {
    await prisma.storeAssignment.upsert({
      where: { userId_darkStoreId: { userId: adminUser.id, darkStoreId: st.id } },
      update: {},
      create: { userId: adminUser.id, darkStoreId: st.id },
    });
  }

  const summary = {
    products: await prisma.product.count(),
    cuts: await prisma.productCut.count(),
    stores: await prisma.darkStore.count(),
    adminStoreAssignments: await prisma.storeAssignment.count(),
    batches: await prisma.batch.count(),
    faqs: await prisma.faqItem.count(),
    users: await prisma.user.count(),
  };
  console.log("Seed complete:", summary);
  console.log(`Admin: ${ADMIN_EMAIL}  Customer: ${CUSTOMER_EMAIL}  (passwords in prisma/seed.ts, overridable via SEED_* env vars)`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
