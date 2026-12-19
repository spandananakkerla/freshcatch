import type { ImageSet } from "../images";
import type { CategoryKey } from "../labels";

// What the home page and the admin Categories screen show (D-174).
export interface HomeCategory { key: CategoryKey; label: string; blurb: string | null; images: ImageSet | null }

export interface AdminCategoryRow {
  key: CategoryKey;
  label: string;
  hsn: string;
  active: boolean;
  productCount: number;
  sortOrder: number;
  blurb: string | null;
  imageId: number | null; // the photo the admin chose; null means the automatic one is used
  chosenThumb: string | null;
  autoThumb: string | null; // the product photo used when none is chosen
  options: { imageId: number; productName: string; thumb: string }[]; // photos of this category's products, to pick from
}
