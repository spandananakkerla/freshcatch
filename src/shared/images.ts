// Picture addresses (D-099). An uploaded picture comes in three sizes from our own server; an older picture can still
// be a plain file under /public/products. Pages ask for the size they need.

export type ImageSize = "thumb" | "medium" | "large";
export interface ImageSet { thumb: string; medium: string; large: string }

export const imageAddress = (id: number, size: ImageSize): string => `/api/images/${id}?s=${size}`;

/** The picture of a product or cut: an uploaded one, else a static file, else null (the drawing is shown). */
export function imageSet(imageId: number | null | undefined, staticUrl?: string | null): ImageSet | null {
  if (imageId) return { thumb: imageAddress(imageId, "thumb"), medium: imageAddress(imageId, "medium"), large: imageAddress(imageId, "large") };
  if (staticUrl) return { thumb: staticUrl, medium: staticUrl, large: staticUrl };
  return null;
}
