import { prisma } from "@/backend/db/client";
import { AdminError } from "@/backend/services/admin/catalogue";
import { audit } from "@/backend/services/admin/audit";
import { CATEGORY_LABELS, type CategoryKey } from "@/shared/labels";
import { imageAddress, imageSet } from "@/shared/images";
import type { AdminCategoryRow, HomeCategory } from "@/shared/types/categories";
import type { ProductView } from "@/shared/types/catalogue";

// The four categories on the home page and the admin screen that edits them (D-174). The names stay fixed (the filters, recipes and Jinn
// use them); the admin chooses the photo, the order and a one-line description.

const KEYS = Object.keys(CATEGORY_LABELS) as CategoryKey[];

/** The cards for the home page, in the admin's order. A category with no chosen photo shows a photo of one of its products (one in stock if possible). */
export async function homeCategories(products: ProductView[]): Promise<HomeCategory[]> {
  const rows = await prisma.categorySetting.findMany();
  const by = new Map(rows.map((r) => [r.category as CategoryKey, r]));
  return KEYS
    .map((key) => {
      const row = by.get(key);
      const mine = products.filter((p) => p.category === key && p.images);
      const auto = mine.find((p) => p.stockState !== "SOLD_OUT") ?? mine[0];
      return { key, label: CATEGORY_LABELS[key], blurb: row?.blurb ?? null, images: imageSet(row?.imageId) ?? auto?.images ?? null, sort: row?.sortOrder ?? 99 };
    })
    .sort((a, b) => a.sort - b.sort)
    .map(({ sort: _sort, ...c }) => c);
}

export async function getAdminCategories(): Promise<AdminCategoryRow[]> {
  const [rows, products] = await Promise.all([
    prisma.categorySetting.findMany(),
    prisma.product.findMany({ where: { active: true, imageId: { not: null } }, orderBy: { name: "asc" }, select: { name: true, category: true, imageId: true } }),
  ]);
  const by = new Map(rows.map((r) => [r.category as CategoryKey, r]));
  return KEYS
    .map((key) => {
      const row = by.get(key);
      const options = products.filter((p) => p.category === key && p.imageId).map((p) => ({ imageId: p.imageId as number, productName: p.name, thumb: imageAddress(p.imageId as number, "thumb") }));
      return {
        key, label: CATEGORY_LABELS[key], sortOrder: row?.sortOrder ?? 99, blurb: row?.blurb ?? null, imageId: row?.imageId ?? null,
        chosenThumb: row?.imageId ? imageAddress(row.imageId, "thumb") : null, autoThumb: options[0]?.thumb ?? null, options,
      };
    })
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export interface CategoryEdit { category: CategoryKey; sortOrder?: number; blurb?: string | null; imageId?: number | null }

export async function updateCategory(edit: CategoryEdit, actor: { id: number; email: string }): Promise<void> {
  if (!KEYS.includes(edit.category)) throw new AdminError("That category does not exist.", 404);
  if (edit.imageId) {
    const img = await prisma.productImage.findUnique({ where: { id: edit.imageId }, select: { id: true } });
    if (!img) throw new AdminError("That picture was not found. Please upload it again.", 400);
  }
  const data = {
    ...(edit.sortOrder !== undefined ? { sortOrder: edit.sortOrder } : {}),
    ...(edit.blurb !== undefined ? { blurb: edit.blurb && edit.blurb.trim() ? edit.blurb.trim() : null } : {}),
    ...(edit.imageId !== undefined ? { imageId: edit.imageId } : {}),
  };
  await prisma.$transaction(async (tx) => {
    const before = await tx.categorySetting.findUnique({ where: { category: edit.category } });
    await tx.categorySetting.upsert({ where: { category: edit.category }, update: data, create: { category: edit.category, sortOrder: 99, ...data } });
    await audit(tx, actor.email, "CATEGORY_UPDATE", "CategorySetting", edit.category, before, data);
  });
}
