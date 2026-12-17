import type { MetadataRoute } from "next";
import { SITE_URL } from "@/backend/config";
import { listSlugs } from "@/backend/services/catalogue";

// Static pages now. Product and category URLs are added once the catalogue pages exist (Phase 2).
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const entry = (path: string, priority: number, changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"]) => ({
    url: `${SITE_URL}${path}`,
    lastModified: now,
    changeFrequency,
    priority,
  });
  let slugs: string[] = [];
  try { slugs = await listSlugs(); } catch { /* no database yet: static pages only */ }
  return [
    ...slugs.map((s) => entry(`/products/${s}`, 0.8, "daily")),
    entry("/", 1.0, "daily"),
    entry("/products", 0.9, "daily"),
    entry("/faq", 0.7, "weekly"),
    entry("/about", 0.5, "monthly"),
    entry("/privacy", 0.4, "monthly"),
    entry("/accessibility", 0.4, "monthly"),
  ];
}
