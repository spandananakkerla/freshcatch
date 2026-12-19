import "dotenv/config";
import { existsSync } from "node:fs";
import { join } from "node:path";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { dummyGstin, STATE_CODE } from "../src/shared/rules/gst";
import { istToday } from "../src/shared/rules/time";
import { faqs, landing, originFor, products, reviewers, sampleReviews, settings, slots, stores } from "./seed-data";

const connectionString = process.env.DATABASE_URL;
if (!connectionString || connectionString.includes("USER:PASSWORD")) {
  console.error("DATABASE_URL is missing or still the placeholder. Add your Neon connection string to .env first.");
  process.exit(1);
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL ?? "admin@freshcatch.test";
const CUSTOMER_EMAIL = process.env.SEED_CUSTOMER_EMAIL ?? "customer@freshcatch.test";
// The customer login is a public demo credential for a fictional account. The admin password is never written in code:
// set SEED_ADMIN_PASSWORD, or a random one is made and printed once at the end of the seed.
const GENERATED_ADMIN_PASSWORD = !process.env.SEED_ADMIN_PASSWORD;
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD ?? `${crypto.randomUUID()}-${crypto.randomUUID().slice(0, 8)}`;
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

  // The four categories that come with the shop (D-202). An admin can add more later; existing ones are left as they are.
  for (const [i, c] of [["CHICKEN", "Chicken", "0207"], ["MUTTON", "Mutton", "0204"], ["FISH", "Fish", "0302"], ["PRAWNS", "Prawns", "0306"]].entries()) {
    await prisma.shopCategory.upsert({ where: { key: c[0] }, update: {}, create: { key: c[0], name: c[1], hsn: c[2], sortOrder: i + 1 } });
  }

  // Products, tags, cuts
  const productIds = new Map<string, number>();
  for (const p of products) {
    const row = await prisma.product.upsert({
      where: { slug: p.slug },
      update: {},
      create: {
        slug: p.slug,
        usualLandingTime: landing[p.slug]?.landed ?? "06:00",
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
    // A photo dropped into public/products/<slug>.(jpg|jpeg|png|webp) is picked up for products that have none yet (D-096).
    if (!row.imageUrl) {
      const file = ["jpg", "jpeg", "png", "webp"].map((e) => `${p.slug}.${e}`).find((f) => existsSync(join("public", "products", f)));
      if (file) await prisma.product.update({ where: { id: row.id }, data: { imageUrl: `/products/${file}` } });
    }
    // Products that already exist keep their data, but any cut added to the seed since is created (safe to repeat).
    for (const c of p.cuts) {
      await prisma.productCut.upsert({
        where: { productId_cut: { productId: row.id, cut: c.cut } },
        update: {},
        create: { productId: row.id, cut: c.cut, pricePerKgPaise: rupeesToPaise(c.rupeesPerKg), yieldPercent: c.yieldPercent, servesPer500gMin: c.servesMin, servesPer500gMax: c.servesMax, piecesPer500gApprox: c.pieces ?? null },
      });
    }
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
          serviceRadiusKm: s.radiusKm, // a whole metro, not just the neighbourhood (D-087, D-094)
          dailyStockTemplate: template,
          slotTemplates: {
            create: slots.map((sl) => ({ startTime: sl.start, endTime: sl.end, cutoffMinutes: 120 })), // no own limit: they use the store's, then the global default (D-108)
          },
        },
      });
    }

    // A made-up GSTIN that looks real, per state, for stores that have none yet (D-110).
    if (!store.gstin && STATE_CODE[s.city]) await prisma.darkStore.update({ where: { id: store.id }, data: { gstin: dummyGstin(STATE_CODE[s.city]) } });
    if (store.serviceRadiusKm !== s.radiusKm) await prisma.darkStore.update({ where: { id: store.id }, data: { serviceRadiusKm: s.radiusKm } });

    // The store's daily stock list gains any product added to the seed since the store was created.
    const have = (store.dailyStockTemplate ?? {}) as Record<string, number>;
    if (Object.keys(template).some((k) => !(k in have))) {
      await prisma.darkStore.update({ where: { id: store.id }, data: { dailyStockTemplate: { ...template, ...have } } });
    }

    // Per product: today's batch if the store has none yet (new store or new product), otherwise just bring the origin up to date.
    for (const p of products) {
      const productId = productIds.get(p.slug)!;
      const exists = await prisma.batch.count({ where: { darkStoreId: store.id, productId, receivedOn: today } });
      if (exists > 0) {
        await prisma.batch.updateMany({ where: { darkStoreId: store.id, productId, receivedOn: today }, data: { origin: originFor(p.slug, s) } });
        continue;
      }
      const grams = p.dailyStockKg * 1000;
      const batch = await prisma.batch.create({
        data: {
          darkStoreId: store.id,
          productId,
          receivedOn: today,
          expiresOn: today, // fresh stock expires end of day (D-042)
          grossReceived: grams,
          onHandG: grams,
          supplier: "Demo supplier",
          lotCode: `DEMO-${today.toISOString().slice(0, 10)}-${p.slug}`,
          origin: originFor(p.slug, s),
          landedAt: landing[p.slug] ? new Date(`${today.toISOString().slice(0, 10)}T${landing[p.slug].landed}:00+05:30`) : null,
        },
      });
      await prisma.stockMovement.create({ data: { batchId: batch.id, type: "RECEIVE", grams, reason: "Seed: daily stock" } });
    }
  }

  // Sample customers and their reviews (safe to repeat: existing ones are left as they are).
  const reviewerIds: number[] = [];
  for (const name of reviewers) {
    const email = `${name.toLowerCase().replace(/[^a-z]+/g, ".")}@freshcatch.test`;
    const row = await prisma.user.upsert({
      where: { email },
      update: {},
      create: { name, email, passwordHash: await bcrypt.hash(crypto.randomUUID(), 10), role: "CUSTOMER" }, // nobody can log in as them
    });
    reviewerIds.push(row.id);
  }
  for (const [slug, list] of Object.entries(sampleReviews)) {
    const productId = productIds.get(slug);
    if (!productId) continue;
    for (const [who, rating, text] of list) {
      await prisma.review.upsert({
        where: { userId_productId: { userId: reviewerIds[who], productId } },
        update: {},
        create: { userId: reviewerIds[who], productId, rating, text },
      });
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
  // Keyed by question so a corrected answer reaches databases that already have the item; the retired wording is removed.
  await prisma.faqItem.deleteMany({ where: { question: "Is my card really charged?" } });
  for (const [i, f] of faqs.entries()) {
    const existing = await prisma.faqItem.findFirst({ where: { question: f.question } });
    if (existing) await prisma.faqItem.update({ where: { id: existing.id }, data: { category: f.category, answer: f.answer, sortOrder: i } });
    else await prisma.faqItem.create({ data: { category: f.category, question: f.question, answer: f.answer, sortOrder: i } });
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
  console.log(`Admin: ${ADMIN_EMAIL}  Customer: ${CUSTOMER_EMAIL}  (customer password in README; override with SEED_CUSTOMER_PASSWORD)`);
  if (GENERATED_ADMIN_PASSWORD) console.log("No SEED_ADMIN_PASSWORD was set, so the admin got a random password that is not shown. Set a known one with: npx tsx prisma/set-admin-password.ts <host start>");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
