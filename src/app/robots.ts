import type { MetadataRoute } from "next";
import { SITE_INDEXABLE, SITE_URL } from "@/backend/config";

// Spec: design/seo-sitemap-accessibility.md section 2.
export default function robots(): MetadataRoute.Robots {
  if (!SITE_INDEXABLE) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api/", "/cart", "/checkout", "/orders", "/account", "/payment/", "/*?q="],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
