"use client";

import { useState } from "react";
import PurchasePanel from "@/frontend/components/product/PurchasePanel";
import RecipePanel from "@/frontend/components/product/RecipePanel";
import type { CutRecipes } from "@/shared/rules/recipes";
import ProductImage from "@/frontend/components/ui/ProductImage";
import { cutLabel, type CategoryKey } from "@/shared/labels";
import type { ImageSet } from "@/shared/images";
import type { CutView, StockState } from "@/shared/types/catalogue";

/**
 * The top of a product page: the picture and the purchase panel share the chosen cut, so picking a cut that has its own
 * photo changes the picture (D-099). A cut without a photo shows the product's.
 */
export default function ProductTop({ slug, category, name, imageAlt, images, cuts, stockState, loggedIn, cleaningFeePaise, recipes, aiRecipes, children }: {
  recipes: Record<number, CutRecipes>; aiRecipes: boolean;
  slug: string; category: CategoryKey; name: string; imageAlt: string | null; images: ImageSet | null; cuts: CutView[];
  stockState: StockState; loggedIn: boolean; cleaningFeePaise: number; children: React.ReactNode;
}) {
  const [cutId, setCutId] = useState((cuts.find((c) => c.available) ?? cuts[0]).id);
  const cut = cuts.find((c) => c.id === cutId);
  const shown = cut?.images ?? images;
  const alt = cut?.images ? `${name}, ${cutLabel(category, cut.cut).toLowerCase()}` : imageAlt;
  return (
    <div className="pgrid2">
      <div>
        <div className="card" style={{ position: "relative", height: 340, overflow: "hidden", background: "var(--tile)" }}>
          <ProductImage key={cutId + (cut?.images ? "c" : "p")} slug={slug} category={category} name={name} images={shown} alt={alt} priority />
        </div>
        <div style={{ marginTop: 18 }}>{children}</div>
        {cut && recipes[cut.id] && <RecipePanel cutId={cut.id} cutName={cutLabel(category, cut.cut)} initial={recipes[cut.id]} aiEnabled={aiRecipes} />}
      </div>
      <PurchasePanel category={category} slug={slug} cuts={cuts} stockState={stockState} loggedIn={loggedIn} cleaningFeePaise={cleaningFeePaise} cutId={cutId} onCutChange={setCutId} />
    </div>
  );
}
