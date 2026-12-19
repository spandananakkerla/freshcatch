import type { Metadata } from "next";
import AdminReviewsView from "@/frontend/views/admin/AdminReviewsView";
import { requirePermission } from "@/backend/auth/admin";
import { listReviews } from "@/backend/services/admin/reviews";
import { can } from "@/shared/rules/permissions";
import { pageLimit } from "@/shared/rules/paging";

export const metadata: Metadata = { title: "Admin: reviews", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminReviewsPage({ searchParams }: { searchParams: Promise<{ show?: string; limit?: string }> }) {
  const { ctx } = await requirePermission("reviews.view");
  const sp = await searchParams;
  const filter = sp.show === "hidden" ? "hidden" : "all";
  const limit = pageLimit(sp.limit, 25);
  const { rows, total, hiddenCount } = await listReviews(filter, limit);
  return <AdminReviewsView rows={rows} total={total} hiddenCount={hiddenCount} filter={filter} limit={limit} canModerate={can(ctx.permissions, "reviews.moderate")} />;
}
