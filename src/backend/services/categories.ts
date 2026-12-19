import { prisma } from "@/backend/db/client";
import { AdminError } from "@/backend/services/admin/catalogue";
import { audit } from "@/backend/services/admin/audit";
import { imageAddress, imageSet } from "@/shared/images";
import { categoryKeyFromName, categoryProblem } from "@/shared/rules/categories";
import type { AdminCategoryRow, HomeCategory } from "@/shared/types/categories";
import type { ProductView } from "@/shared/types/catalogue";

// Product categories (D-174, D-202). An admin can add a category, rename it, set its GST code (HSN), photo, place in the row and one-line
// description, switch it off, and delete it while it has no products. The key (CHICKEN, FARM_EGGS ...) is made from the name once and
// never changes, so products, filters and old orders keep working when a name is edited.

export interface CategoryInfo { key: string; name: string; hsn: string; active: boolean; sortOrder: number }

let cache: { at: number; list: CategoryInfo[] } | null = null;
/** Every category, in the admin's order. The shop reads a copy kept for 3 seconds; admin screens pass `fresh` and always read the database, so a category just added is there at once. */
export async function allCategories(fresh = false): Promise<CategoryInfo[]> {
  if (!fresh && cache && Date.now() - cache.at < 3_000) return cache.list;
  const rows = await prisma.shopCategory.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { key: true, name: true, hsn: true, active: true, sortOrder: true } });
  cache = { at: Date.now(), list: rows };
  return rows;
}
export const forgetCategories = () => { cache = null; };
export async function categoryMap(fresh = false): Promise<Map<string, CategoryInfo>> { return new Map((await allCategories(fresh)).map((c) => [c.key, c])); }
/** The categories a customer can choose and a new product can use. */
export async function activeCategories(fresh = false): Promise<CategoryInfo[]> { return (await allCategories(fresh)).filter((c) => c.active); }

/** The cards for the home page, in the admin's order. A category with no chosen photo shows a photo of one of its products (one in stock if possible). Empty or switched-off categories are left out. */
export async function homeCategories(products: ProductView[]): Promise<HomeCategory[]> {
  const rows = await prisma.shopCategory.findMany({ where: { active: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
  return rows
    .map((row) => {
      const mine = products.filter((p) => p.category === row.key);
      const withPic = mine.filter((p) => p.images);
      const auto = withPic.find((p) => p.stockState !== "SOLD_OUT") ?? withPic[0];
      return { key: row.key, label: row.name, blurb: row.blurb, images: imageSet(row.imageId) ?? auto?.images ?? null, count: mine.length };
    })
    .filter((c) => c.count > 0)
    .map(({ count: _count, ...c }) => c);
}

export async function getAdminCategories(): Promise<AdminCategoryRow[]> {
  const [rows, products] = await Promise.all([
    prisma.shopCategory.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    prisma.product.findMany({ orderBy: { name: "asc" }, select: { name: true, category: true, imageId: true, active: true } }),
  ]);
  return rows.map((row) => {
    const mine = products.filter((p) => p.category === row.key);
    const options = mine.filter((p) => p.active && p.imageId).map((p) => ({ imageId: p.imageId as number, productName: p.name, thumb: imageAddress(p.imageId as number, "thumb") ?? "" }));
    return { key: row.key, label: row.name, hsn: row.hsn, active: row.active, productCount: mine.length, sortOrder: row.sortOrder, blurb: row.blurb, imageId: row.imageId, chosenThumb: row.imageId ? imageAddress(row.imageId, "thumb") : null, autoThumb: options[0]?.thumb ?? null, options };
  });
}

export interface CategoryEdit { category: string; name?: string; hsn?: string; sortOrder?: number; blurb?: string | null; imageId?: number | null; active?: boolean }

export async function updateCategory(edit: CategoryEdit, actor: { id: number; email: string }): Promise<void> {
  const before = await prisma.shopCategory.findUnique({ where: { key: edit.category } });
  if (!before) throw new AdminError("That category does not exist.", 404);
  if (edit.imageId && !(await prisma.productImage.findUnique({ where: { id: edit.imageId }, select: { id: true } }))) throw new AdminError("That picture was not found. Please upload it again.", 400);
  const others = await prisma.shopCategory.findMany({ where: { key: { not: before.key } }, select: { name: true, key: true } });
  const problem = categoryProblem({ name: edit.name ?? before.name, hsn: edit.hsn ?? before.hsn, blurb: edit.blurb ?? before.blurb }, { names: others.map((o) => o.name), keys: others.map((o) => o.key) }, false);
  if (problem) throw new AdminError(problem);
  if (edit.active === false && before.active) {
    const live = await prisma.product.count({ where: { category: before.key, active: true } });
    if (live > 0) throw new AdminError(`${live} active ${live === 1 ? "product is" : "products are"} in this category. Move or switch them off first.`, 409);
  }
  const data = {
    ...(edit.name !== undefined ? { name: edit.name.trim() } : {}),
    ...(edit.hsn !== undefined ? { hsn: edit.hsn.trim() } : {}),
    ...(edit.sortOrder !== undefined ? { sortOrder: edit.sortOrder } : {}),
    ...(edit.blurb !== undefined ? { blurb: edit.blurb && edit.blurb.trim() ? edit.blurb.trim() : null } : {}),
    ...(edit.imageId !== undefined ? { imageId: edit.imageId } : {}),
    ...(edit.active !== undefined ? { active: edit.active } : {}),
  };
  await prisma.$transaction(async (tx) => {
    await tx.shopCategory.update({ where: { key: before.key }, data });
    await audit(tx, actor.email, "CATEGORY_UPDATE", "ShopCategory", before.key, { name: before.name, hsn: before.hsn, active: before.active, sortOrder: before.sortOrder, blurb: before.blurb }, data);
  });
  forgetCategories();
}

export async function createCategory(input: { name: string; hsn: string; blurb?: string | null }, actor: { id: number; email: string }): Promise<string> {
  const all = await prisma.shopCategory.findMany({ select: { name: true, key: true, sortOrder: true } });
  const problem = categoryProblem(input, { names: all.map((a) => a.name), keys: all.map((a) => a.key) }, true);
  if (problem) throw new AdminError(problem);
  const key = categoryKeyFromName(input.name);
  await prisma.$transaction(async (tx) => {
    await tx.shopCategory.create({ data: { key, name: input.name.trim(), hsn: input.hsn.trim(), blurb: input.blurb?.trim() || null, sortOrder: Math.max(0, ...all.map((a) => a.sortOrder)) + 1 } });
    await audit(tx, actor.email, "CATEGORY_CREATE", "ShopCategory", key, undefined, { name: input.name.trim(), hsn: input.hsn.trim() });
  });
  forgetCategories();
  return key;
}

/** Deletes a category that has no products at all. A category with products is switched off instead. */
export async function deleteCategory(key: string, actor: { id: number; email: string }): Promise<void> {
  const row = await prisma.shopCategory.findUnique({ where: { key } });
  if (!row) throw new AdminError("That category does not exist.", 404);
  const n = await prisma.product.count({ where: { category: key } });
  if (n > 0) throw new AdminError(`${n} ${n === 1 ? "product is" : "products are"} in this category, so it cannot be deleted. Switch it off instead.`, 409);
  await prisma.$transaction(async (tx) => { await tx.shopCategory.delete({ where: { key } }); await audit(tx, actor.email, "CATEGORY_DELETE", "ShopCategory", key, { name: row.name, hsn: row.hsn }, undefined); });
  forgetCategories();
}
