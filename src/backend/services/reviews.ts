import { prisma } from "@/backend/db/client";
import { advanceDemoOrders } from "@/backend/services/progress";
import { cleanReviewText, displayName, summariseRatings } from "@/shared/rules/review";
import type { ProductReviews, ReviewEligibility } from "@/shared/types/reviews";

export class ReviewError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

/** The newest delivered order item of this product that belongs to the user, or null (they have not received it). */
async function deliveredItemId(userId: number, productId: number): Promise<number | null> {
  await advanceDemoOrders({ userId }); // orders move on when looked at, so bring this customer's orders up to date first
  const item = await prisma.orderItem.findFirst({
    where: { order: { userId, status: "DELIVERED" }, productCut: { productId } },
    orderBy: { id: "desc" },
    select: { id: true },
  });
  return item?.id ?? null;
}

/** Ratings, reviews and the summary of a product, plus whether this visitor may write one. */
export async function getProductReviews(productId: number, userId: number | null): Promise<ProductReviews> {
  const [rows, summaryRow, delivered] = await Promise.all([
    prisma.review.findMany({ where: { productId, hidden: false }, orderBy: { createdAt: "desc" }, include: { user: { select: { name: true } } } }),
    prisma.reviewSummary.findUnique({ where: { productId } }),
    userId ? deliveredItemId(userId, productId) : Promise.resolve(null),
  ]);
  const mineRow = userId ? rows.find((r) => r.userId === userId) : undefined;
  const eligibility: ReviewEligibility = !userId ? "LOGGED_OUT" : delivered || mineRow ? "CAN_REVIEW" : "NOT_BOUGHT";
  return {
    ratings: summariseRatings(rows.map((r) => r.rating)),
    reviews: rows.slice(0, 30).map((r) => ({ id: r.id, name: displayName(r.user.name), rating: r.rating, text: r.text, createdAt: r.createdAt, verified: r.orderItemId !== null, mine: r.userId === userId })),
    mine: mineRow ? { rating: mineRow.rating, text: mineRow.text ?? "" } : null,
    eligibility,
    customersSay: summaryRow && rows.length >= 3 ? { summary: summaryRow.summary, tags: (summaryRow.tags as string[]) ?? [], aiGenerated: summaryRow.aiGenerated, reviewCount: summaryRow.reviewCount } : null,
  };
}

/** Creates or edits the user's one review of a product. Only someone who has received the product may review it. */
export async function saveReview(userId: number, slug: string, input: { rating: number; text: string }): Promise<{ productId: number }> {
  const product = await prisma.product.findFirst({ where: { slug, active: true }, select: { id: true } });
  if (!product) throw new ReviewError("Product not found.", 404);
  const existing = await prisma.review.findUnique({ where: { userId_productId: { userId, productId: product.id } } });
  const itemId = await deliveredItemId(userId, product.id);
  if (!itemId && !existing) throw new ReviewError("You can review a product after it has been delivered to you.", 403);
  const text = cleanReviewText(input.text) || null;
  await prisma.review.upsert({
    where: { userId_productId: { userId, productId: product.id } },
    update: { rating: input.rating, text, ...(itemId ? { orderItemId: itemId } : {}) },
    create: { userId, productId: product.id, orderItemId: itemId, rating: input.rating, text },
  });
  return { productId: product.id };
}
