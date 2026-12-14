import Image from "next/image";
import type { CategoryKey } from "@/shared/labels";
import ProductIcon, { kindForCategory } from "@/frontend/components/ui/ProductIcon";

interface Props {
  category: CategoryKey;
  name: string;
  imageUrl: string | null;
  imageAlt: string | null;
  size?: number; // icon size used when there is no photo
  priority?: boolean;
  sizes?: string;
}

// Photo when the product has one (D-069), otherwise the themeable icon. Parent must be position: relative with a size.
export default function ProductImage({ category, name, imageUrl, imageAlt, size = 120, priority, sizes }: Props) {
  if (imageUrl) {
    return <Image src={imageUrl} alt={imageAlt ?? name} fill priority={priority} sizes={sizes ?? "(max-width: 900px) 100vw, 600px"} style={{ objectFit: "cover" }} />;
  }
  return (
    <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center" }} aria-hidden="true">
      <ProductIcon kind={kindForCategory(category)} mode="fill" size={size} />
    </div>
  );
}
