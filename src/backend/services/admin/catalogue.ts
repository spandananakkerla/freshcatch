import { prisma } from "@/backend/db/client";
import { audit } from "@/backend/services/admin/audit";
import type { ProductInput } from "@/backend/validation/admin";
import type { CategoryKey, CutKey, TagKey } from "@/shared/labels";
import { cutProblems, slugify } from "@/shared/rules/catalogue";
import type { AdminProductDetail, AdminProductRow } from "@/shared/types/admin";

export class AdminError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

const include = { cuts: { orderBy: { pricePerKgPaise: "asc" as const } }, tags: true };
type Row = Awaited<ReturnType<typeof prisma.product.findFirstOrThrow<{ include: typeof include }>>>;

function toRow(p: Row): AdminProductRow {
  return {
    id: p.id, slug: p.slug, name: p.name, category: p.category as CategoryKey, active: p.active,
    cuts: p.cuts.map((c) => ({ id: c.id, cut: c.cut as CutKey, pricePerKgPaise: c.pricePerKgPaise, yieldPercent: c.yieldPercent, servesMin: c.servesPer500gMin, servesMax: c.servesPer500gMax, active: c.active })),
  };
}

export async function listAdminProducts(): Promise<AdminProductRow[]> {
  return (await prisma.product.findMany({ include, orderBy: [{ category: "asc" }, { name: "asc" }] })).map(toRow);
}

export async function getAdminProduct(id: number): Promise<AdminProductDetail | null> {
  const p = await prisma.product.findUnique({ where: { id }, include });
  return p ? { ...toRow(p), description: p.description, tags: p.tags.map((t) => t.tag as TagKey) } : null;
}

function check(input: ProductInput) {
  const problems = cutProblems(input.cuts);
  if (input.cuts.some((c) => c.servesMin > c.servesMax)) problems.push("Serves: the smaller number cannot be above the larger one.");
  if (problems.length) throw new AdminError(problems[0]);
}

export async function createProduct(input: ProductInput, actor: string): Promise<{ id: number }> {
  check(input);
  const slug = input.slug || slugify(input.name);
  if (!slug) throw new AdminError("Enter a name that has letters or numbers.");
  if (await prisma.product.findUnique({ where: { slug } })) throw new AdminError("A product with this web address already exists. Change the name or the address.", 409);
  const created = await prisma.product.create({
    data: {
      slug, name: input.name, category: input.category, description: input.description, active: input.active,
      tags: { create: input.tags.map((tag) => ({ tag })) },
      cuts: { create: input.cuts.map((c) => ({ cut: c.cut, pricePerKgPaise: c.pricePerKgPaise, yieldPercent: c.yieldPercent, servesPer500gMin: c.servesMin, servesPer500gMax: c.servesMax, active: c.active })) },
    },
  });
  await audit(prisma, actor, "PRODUCT_CREATE", "Product", created.id, undefined, { slug, name: input.name, cuts: input.cuts });
  return { id: created.id };
}

/**
 * Updates a product. The web address (slug) never changes, so links and search results keep working.
 * Cuts are never deleted (past orders point to them): a cut is switched off instead. Price changes apply to new carts
 * and orders only; placed orders keep the price they were sold at.
 */
export async function updateProduct(id: number, input: ProductInput, actor: string): Promise<void> {
  const before = await getAdminProduct(id);
  if (!before) throw new AdminError("Product not found.", 404);
  check(input);
  await prisma.$transaction(async (tx) => {
    await tx.product.update({ where: { id }, data: { name: input.name, category: input.category, description: input.description, active: input.active } });
    await tx.productTag.deleteMany({ where: { productId: id } });
    if (input.tags.length) await tx.productTag.createMany({ data: input.tags.map((tag) => ({ productId: id, tag })) });
    for (const c of input.cuts) {
      const data = { pricePerKgPaise: c.pricePerKgPaise, yieldPercent: c.yieldPercent, servesPer500gMin: c.servesMin, servesPer500gMax: c.servesMax, active: c.active };
      await tx.productCut.upsert({ where: { productId_cut: { productId: id, cut: c.cut } }, update: data, create: { productId: id, cut: c.cut, ...data } });
    }
    // A cut the form no longer lists is switched off, never deleted.
    await tx.productCut.updateMany({ where: { productId: id, cut: { notIn: input.cuts.map((c) => c.cut) } }, data: { active: false } });
    await audit(tx, actor, "PRODUCT_UPDATE", "Product", id, before, { name: input.name, active: input.active, tags: input.tags, cuts: input.cuts });
  });
}
