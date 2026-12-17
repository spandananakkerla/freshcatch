import CategoryEditor from "@/frontend/components/admin/CategoryEditor";
import type { AdminCategoryRow } from "@/shared/types/categories";

export default function AdminCategoriesView({ categories }: { categories: AdminCategoryRow[] }) {
  return (
    <>
      <div className="ttl"><h1>Categories</h1><p>The four cards under Shop by category on the home page. Pick a real photo for each, set the order and add a short description. Names stay as they are, because the filters and recipes use them.</p></div>
      {categories.map((c) => <CategoryEditor key={`${c.key}-${c.imageId}-${c.sortOrder}-${c.blurb}`} c={c} />)}
    </>
  );
}
