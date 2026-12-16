import type { CategoryKey } from "@/shared/labels";
import type { ImageSet } from "@/shared/images";
import ProductArt from "@/frontend/components/ui/ProductArt";

// A picture when the product (or the chosen cut) has one, otherwise its drawn picture (D-069, D-096, D-099).
// The parent must be position: relative with a size.
export default function ProductImage({ slug, category, name, images, alt, priority }: { slug: string; category: CategoryKey; name: string; images: ImageSet | null; alt?: string | null; priority?: boolean }) {
  if (images) {
    // eslint-disable-next-line @next/next/no-img-element -- already resized to the right size by our own server
    return <img src={images.large} alt={alt ?? name} loading={priority ? "eager" : "lazy"} decoding="async" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />;
  }
  return (
    <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", padding: 18, color: "var(--ink)" }}>
      <ProductArt slug={slug} category={category} title={alt ?? name} />
    </div>
  );
}

/** The small square picture in lists (44 px): the thumbnail, or the drawn picture. */
export function ProductThumb({ slug, category, name, images }: { slug: string; category: CategoryKey; name: string; images: ImageSet | null }) {
  if (images) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={images.thumb} alt="" width={44} height={44} loading="lazy" decoding="async" style={{ objectFit: "cover", borderRadius: 10, display: "block" }} />;
  }
  return <span style={{ color: "var(--ink)", display: "grid" }} aria-hidden="true"><ProductArt slug={slug} category={category} size={30} /><span className="visually-hidden">{name}</span></span>;
}
