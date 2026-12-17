import { prisma } from "@/backend/db/client";
import { imageSet } from "@/shared/images";
import { cutLabel, type CategoryKey, type CutKey } from "@/shared/labels";
import { MAX_CART_LINES, MAX_QTY_PER_LINE } from "@/shared/rules/limits";
import type { CartLine, CartView, LineIssue } from "@/shared/types/cart";
import { DEFAULT_CLEANING_FEE_PAISE, cartTotals, lineCleaningPaise, lineWeightPaise, shortProducts, type PricedLine } from "@/shared/rules/pricing";
import { istToday } from "@/shared/rules/time";




export async function getCleaningFeePaise(): Promise<number> {
  const s = await prisma.appSetting.findUnique({ where: { key: "cleaning_fee_paise" } });
  return typeof s?.value === "number" && s.value >= 0 ? s.value : DEFAULT_CLEANING_FEE_PAISE;
}

/** The user's cart, priced and checked against the given store's stock today. */
export async function getCartView(userId: number, store: { id: number; deliveryFeePaise: number; minOrderPaise: number } | null): Promise<CartView> {
  const [cart, cleaningFeePaise] = await Promise.all([
    prisma.cart.findUnique({
      where: { userId },
      include: { items: { orderBy: { id: "asc" }, include: { productCut: { include: { product: true } } } } },
    }),
    getCleaningFeePaise(),
  ]);
  const items = cart?.items ?? [];

  const availableGross = new Map<number, number>();
  if (store && items.length) {
    const productIds = [...new Set(items.map((i) => i.productCut.productId))];
    const batches = await prisma.batch.findMany({ where: { darkStoreId: store.id, productId: { in: productIds }, expiresOn: { gte: istToday() } } });
    for (const b of batches) availableGross.set(b.productId, (availableGross.get(b.productId) ?? 0) + Math.max(0, b.onHandG - b.reservedG));
  }

  const priced: PricedLine[] = items.map((i) => ({
    productId: i.productCut.productId,
    pricePerKgPaise: i.productCut.pricePerKgPaise,
    yieldPercent: i.productCut.yieldPercent,
    netG: i.netG,
    qty: i.qty,
    cleaning: i.cleaning,
  }));
  const short = new Set(store ? shortProducts(priced, availableGross) : []);

  const lines: CartLine[] = items.map((i, idx) => {
    const p = i.productCut.product;
    const unavailable = !i.productCut.active || !p.active;
    const issue: LineIssue | null = unavailable
      ? "UNAVAILABLE"
      : store && short.has(p.id)
        ? (availableGross.get(p.id) ?? 0) === 0 ? "SOLD_OUT" : "NOT_ENOUGH"
        : null;
    return {
      id: i.id,
      productId: p.id,
      slug: p.slug,
      images: imageSet(i.productCut.imageId, null) ?? imageSet(p.imageId, p.imageUrl), // the cut's picture first
      name: p.name,
      category: p.category as CategoryKey,
      cutName: cutLabel(p.category as CategoryKey, i.productCut.cut as CutKey),
      productCutId: i.productCutId,
      netG: i.netG,
      qty: i.qty,
      cleaning: i.cleaning,
      pricePerKgPaise: i.productCut.pricePerKgPaise,
      yieldPercent: i.productCut.yieldPercent,
      weightPaise: lineWeightPaise(priced[idx]),
      cleaningPaise: lineCleaningPaise(priced[idx], cleaningFeePaise),
      issue,
    };
  });

  const deliveryFeePaise = store?.deliveryFeePaise ?? 0;
  const minOrderPaise = store?.minOrderPaise ?? 0;
  const totals = cartTotals(priced, { cleaningFeePaise, deliveryFeePaise, minOrderPaise });
  const hasIssues = lines.some((l) => l.issue === "UNAVAILABLE");
  const shortToday = [...new Set(lines.filter((l) => l.issue === "SOLD_OUT" || l.issue === "NOT_ENOUGH").map((l) => l.name))];
  return {
    lines,
    totals,
    cleaningFeePaise,
    deliveryFeePaise,
    minOrderPaise,
    count: lines.reduce((s, l) => s + l.qty, 0),
    hasIssues,
    shortToday,
    canCheckout: !!store && lines.length > 0 && !hasIssues && totals.shortfallPaise === 0,
  };
}

export async function cartCount(userId: number): Promise<number> {
  const r = await prisma.cartItem.aggregate({ where: { cart: { userId } }, _sum: { qty: true } });
  return r._sum.qty ?? 0;
}

// ---------- Changing the cart ----------

export class CartError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

/** Adds packs of a cut to the user's cart; the same cut, pack size and cleaning choice merge into one line. Returns the new pack count. */
export async function addItem(userId: number, input: { productCutId: number; netG: number; qty: number; cleaning: boolean }): Promise<number> {
  const cut = await prisma.productCut.findFirst({ where: { id: input.productCutId, active: true, product: { active: true } }, include: { product: true } });
  if (!cut) throw new CartError("This item is no longer available.", 404);
  const cleaning = cut.product.category === "FISH" && input.cleaning; // only fish can be cleaned (D-065)

  const cart = await prisma.cart.upsert({ where: { userId }, create: { userId }, update: {} });
  const existing = await prisma.cartItem.findFirst({ where: { cartId: cart.id, productCutId: input.productCutId, netG: input.netG, cleaning } });
  if (existing) {
    await prisma.cartItem.update({ where: { id: existing.id }, data: { qty: Math.min(MAX_QTY_PER_LINE, existing.qty + input.qty) } });
  } else {
    const lines = await prisma.cartItem.count({ where: { cartId: cart.id } });
    if (lines >= MAX_CART_LINES) throw new CartError(`Your cart can hold up to ${MAX_CART_LINES} different items.`);
    await prisma.cartItem.create({ data: { cartId: cart.id, productCutId: input.productCutId, netG: input.netG, qty: input.qty, cleaning } });
  }
  return cartCount(userId);
}

/** Changes the packs or the cleaning choice of one of the user's own lines. Lines that become identical are merged. */
export async function updateItem(userId: number, input: { itemId: number; qty?: number; cleaning?: boolean }): Promise<void> {
  const item = await prisma.cartItem.findFirst({ where: { id: input.itemId, cart: { userId } }, include: { productCut: { include: { product: true } } } });
  if (!item) throw new CartError("Item not found.", 404);

  const data: { qty?: number; cleaning?: boolean } = {};
  if (input.qty !== undefined) data.qty = input.qty;
  if (input.cleaning !== undefined) data.cleaning = item.productCut.product.category === "FISH" && input.cleaning;
  const targetCleaning = data.cleaning ?? item.cleaning;
  const twin = await prisma.cartItem.findFirst({ where: { cartId: item.cartId, productCutId: item.productCutId, netG: item.netG, cleaning: targetCleaning, NOT: { id: item.id } } });
  if (twin) {
    await prisma.$transaction([
      prisma.cartItem.update({ where: { id: twin.id }, data: { qty: Math.min(MAX_QTY_PER_LINE, twin.qty + (data.qty ?? item.qty)) } }),
      prisma.cartItem.delete({ where: { id: item.id } }),
    ]);
  } else {
    await prisma.cartItem.update({ where: { id: item.id }, data });
  }
}

export async function removeItem(userId: number, itemId: number): Promise<void> {
  const res = await prisma.cartItem.deleteMany({ where: { id: itemId, cart: { userId } } });
  if (res.count === 0) throw new CartError("Item not found.", 404);
}
