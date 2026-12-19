import { prisma } from "@/backend/db/client";
import { categoryLabel, type CategoryKey, type CutKey, type TagKey } from "@/shared/labels";
import { categoryMap } from "@/backend/services/categories";
import type { CutView, ProductFilters, ProductView, StockState } from "@/shared/types/catalogue";
import { imageSet } from "@/shared/images";
import { istToday } from "@/shared/rules/time";
import { grossForNetG, maxNetFromGross } from "@/shared/rules/weights";





export interface StoreForStock {
  id: number;
  dailyStockTemplate: unknown;
}

const LOW_STOCK_FRACTION = 0.2; // matches low_stock_threshold_pct default (D-042)

async function loadProducts(store: StoreForStock | null, where: Record<string, unknown>): Promise<ProductView[]> {
  const today = istToday();
  const rows = await prisma.product.findMany({
    where: { active: true, ...where },
    include: {
      tags: true,
      cuts: { where: { active: true }, orderBy: { pricePerKgPaise: "asc" } },
      batches: store ? { where: { darkStoreId: store.id, expiresOn: { gte: today } } } : false,
    },
    orderBy: { name: "asc" },
  });
  const template = (store?.dailyStockTemplate ?? {}) as Record<string, number>;
  const cats = await categoryMap();

  return rows
    .filter((p) => p.cuts.length > 0 && cats.get(p.category)?.active !== false) // products of a switched-off category are not shown
    .map((p) => {
      const batches = "batches" in p && Array.isArray(p.batches) ? p.batches : [];
      const availableGrossG = batches.reduce((sum, b) => sum + Math.max(0, b.onHandG - b.reservedG), 0);
      const known = store !== null;
      const cuts: CutView[] = p.cuts.map((c) => ({
        id: c.id,
        cut: c.cut as CutKey,
        pricePerKgPaise: c.pricePerKgPaise,
        yieldPercent: c.yieldPercent,
        servesMin: c.servesPer500gMin,
        servesMax: c.servesPer500gMax,
        pieces: c.piecesPer500gApprox,
        maxNetG: known ? maxNetFromGross(availableGrossG, c.yieldPercent) : 0,
        available: known ? availableGrossG >= grossForNetG(250, c.yieldPercent) : false,
        images: imageSet(c.imageId),
      }));
      const startG = template[p.slug] ?? 0;
      const stockState: StockState = !known
        ? "UNKNOWN"
        : !cuts.some((c) => c.available)
          ? "SOLD_OUT"
          : startG > 0 && availableGrossG <= startG * LOW_STOCK_FRACTION
            ? "LOW"
            : "IN_STOCK";
      const bestYield = Math.max(...cuts.map((c) => c.yieldPercent));
      const landed = batches.map((b) => b.landedAt).filter((d): d is Date => !!d).sort((a, b) => b.getTime() - a.getTime())[0] ?? null;
      const origin = batches.find((b) => b.origin)?.origin ?? null;
      return {
        id: p.id,
        slug: p.slug,
        name: p.name,
        category: p.category as CategoryKey,
        categoryName: cats.get(p.category)?.name ?? categoryLabel(p.category),
        description: p.description,
        imageUrl: p.imageUrl,
        imageAlt: p.imageAlt,
        images: imageSet(p.imageId, p.imageUrl),
        tags: p.tags.map((t) => t.tag as TagKey),
        cuts,
        fromPricePerKgPaise: Math.min(...cuts.map((c) => c.pricePerKgPaise)),
        availableGrossG,
        stockState,
        origin,
        landedAt: landed,
        leftNetG: known ? maxNetFromGross(availableGrossG, bestYield) : 0,
        leftPct: known && startG > 0 ? Math.max(0, Math.min(100, Math.round((availableGrossG / startG) * 100))) : 0,
      };
    });
}

export async function listProducts(store: StoreForStock | null, f: ProductFilters = {}): Promise<ProductView[]> {
  const q = f.q?.trim();
  const where: Record<string, unknown> = {};
  if (f.category) where.category = f.category;
  if (f.tag) where.tags = { some: { tag: f.tag } };
  if (f.cut) where.cuts = { some: { cut: f.cut, active: true } };
  if (q) {
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
    ];
  }
  let items = await loadProducts(store, where);
  if (f.inStockOnly) items = items.filter((p) => p.stockState !== "SOLD_OUT");
  if (f.maxPricePerKgRupees) items = items.filter((p) => p.fromPricePerKgPaise <= f.maxPricePerKgRupees! * 100);
  if (f.sort === "price-asc") items.sort((a, b) => a.fromPricePerKgPaise - b.fromPricePerKgPaise);
  else if (f.sort === "price-desc") items.sort((a, b) => b.fromPricePerKgPaise - a.fromPricePerKgPaise);
  else if (f.sort === "landed") items.sort((a, b) => (a.landedAt?.getTime() ?? Infinity) - (b.landedAt?.getTime() ?? Infinity));
  return items;
}

export async function getProduct(store: StoreForStock | null, slug: string): Promise<ProductView | null> {
  const [p] = await loadProducts(store, { slug });
  return p ?? null;
}

export async function listSlugs(): Promise<string[]> {
  const rows = await prisma.product.findMany({ where: { active: true }, select: { slug: true } });
  return rows.map((r) => r.slug);
}
