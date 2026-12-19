import { prisma } from "@/backend/db/client";
import { audit } from "@/backend/services/admin/audit";
import { AdminError } from "@/backend/services/admin/catalogue";
import { refreshSummary } from "@/backend/services/review-summary";
import type { AdminReviewRow } from "@/shared/types/admin-reviews";

// Review moderation (D-194). A hidden review is not shown in the shop, not counted in the rating and not used for the summary.
// Reviews belong to the shared catalogue, so every admin with the permission sees all of them.

const shortName = (full: string) => { const p = full.trim().split(/\s+/); return p.length > 1 ? `${p[0]} ${p[p.length - 1][0]}.` : p[0] ?? "Customer"; };

export async function listReviews(filter: "all" | "hidden", limit: number): Promise<{ rows: AdminReviewRow[]; total: number; hiddenCount: number }> {
  const where = filter === "hidden" ? { hidden: true } : {};
  const [total, hiddenCount, rows] = await Promise.all([
    prisma.review.count({ where }),
    prisma.review.count({ where: { hidden: true } }),
    prisma.review.findMany({ where, orderBy: { id: "desc" }, take: limit, include: { user: { select: { name: true } }, product: { select: { name: true, slug: true } } } }),
  ]);
  return {
    total, hiddenCount,
    rows: rows.map((r) => ({ id: r.id, productName: r.product.name, productSlug: r.product.slug, reviewer: shortName(r.user.name), rating: r.rating, text: r.text, verified: r.orderItemId !== null, createdAt: r.createdAt, hidden: r.hidden, hiddenReason: r.hiddenReason, hiddenBy: r.hiddenBy, hiddenAt: r.hiddenAt })),
  };
}

/** Hides a review (a reason is always required) or shows it again. The product's summary is rebuilt so it matches what the shop shows. */
export async function setReviewHidden(actor: { email: string }, input: { id: number; hidden: boolean; reason?: string }): Promise<void> {
  const reason = (input.reason ?? "").trim();
  if (input.hidden && reason.length < 3) throw new AdminError("Give a reason for hiding the review (a few words).");
  if (reason.length > 120) throw new AdminError("Keep the reason to 120 characters.");
  const productId = await prisma.$transaction(async (tx) => {
    const r = await tx.review.findUnique({ where: { id: input.id }, select: { id: true, hidden: true, productId: true, hiddenReason: true } });
    if (!r) throw new AdminError("That review was not found.", 404);
    if (r.hidden === input.hidden) return null;
    await tx.review.update({ where: { id: r.id }, data: input.hidden ? { hidden: true, hiddenReason: reason, hiddenAt: new Date(), hiddenBy: actor.email } : { hidden: false, hiddenReason: null, hiddenAt: null, hiddenBy: null } });
    await audit(tx, actor.email, input.hidden ? "REVIEW_HIDE" : "REVIEW_SHOW", "Review", r.id, { hidden: r.hidden, reason: r.hiddenReason }, { hidden: input.hidden, reason: input.hidden ? reason : null });
    return r.productId;
  });
  if (productId !== null) await refreshSummary(productId, { ai: false }).catch(() => undefined); // the summary must never stop a moderation
}
