import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductDetailView from "@/frontend/views/ProductDetailView";
import { getCurrentUser } from "@/backend/auth/session";
import { SITE_URL } from "@/backend/config";
import { getCleaningFeePaise } from "@/backend/services/cart";
import { getProduct } from "@/backend/services/catalogue";
import { getProductReviews } from "@/backend/services/reviews";
import { aiRecipesEnabled, recipesForCuts } from "@/backend/services/recipes";
import { getStoreChoice } from "@/backend/services/store";
import { formatRupees } from "@/shared/format";
import { CATEGORY_LABELS, cutLabel } from "@/shared/labels";

export const dynamic = "force-dynamic";

type Params = { slug: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const { store } = await getStoreChoice();
  const product = await getProduct(store, slug);
  if (!product) return { title: "Product not found" };
  const title = `${product.name}, from ${formatRupees(product.fromPricePerKgPaise)}/kg`;
  return {
    title,
    description: `${product.description} Choose your cut and weight. Cut after you order.`,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: { title, description: product.description, type: "website", url: `${SITE_URL}/products/${product.slug}` },
  };
}

export default async function ProductPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const { store } = await getStoreChoice();
  const product = await getProduct(store, slug);
  if (!product) notFound();
  const user = await getCurrentUser();
  const [cleaningFeePaise, reviews, recipes] = await Promise.all([getCleaningFeePaise(), getProductReviews(product.id, user?.id ?? null), recipesForCuts(product)]);

  // Structured data for search engines (SEO), kept with the route because it is page metadata, not UI.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    category: CATEGORY_LABELS[product.category],
    ...(reviews.ratings.count > 0 ? { aggregateRating: { "@type": "AggregateRating", ratingValue: reviews.ratings.average, reviewCount: reviews.ratings.count, bestRating: 5, worstRating: 1 } } : {}),
    offers: product.cuts.map((c) => ({
      "@type": "Offer",
      name: cutLabel(product.category, c.cut),
      priceCurrency: "INR",
      availability: c.available ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
      priceSpecification: {
        "@type": "UnitPriceSpecification",
        price: (c.pricePerKgPaise / 100).toFixed(2),
        priceCurrency: "INR",
        referenceQuantity: { "@type": "QuantitativeValue", value: 1, unitCode: "KGM" },
      },
    })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <ProductDetailView product={product} storeName={store?.name ?? null} loggedIn={!!user} cleaningFeePaise={cleaningFeePaise} reviews={reviews} recipes={recipes} aiRecipes={aiRecipesEnabled()} />
    </>
  );
}
