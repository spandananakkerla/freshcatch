import CategoryEditor from "@/frontend/components/admin/CategoryEditor";
import CategoryNew from "@/frontend/components/admin/CategoryNew";
import type { AdminCategoryRow } from "@/shared/types/categories";

export default function AdminCategoriesView({ categories }: { categories: AdminCategoryRow[] }) {
  return (
    <>
      <div className="ttl"><h1>Categories</h1><p>The cards under Shop by category on the home page. Add a category, rename it, set its GST code, photo, place and description, and switch it on or off. A category with products cannot be deleted: switch it off instead.</p></div>
      <CategoryNew />
      {categories.map((c) => <CategoryEditor key={`${c.key}-${c.imageId}-${c.sortOrder}-${c.blurb}-${c.label}-${c.hsn}-${c.active}`} c={c} />)}
    </>
  );
}
