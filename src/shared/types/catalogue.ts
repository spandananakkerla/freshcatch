import type { ImageSet } from "../images";
import type { CategoryKey, CutKey, TagKey } from "../labels";

// Data shapes for the product catalogue. The backend produces them and the frontend renders them.

/** UNKNOWN: no location chosen yet, so there is no store to read stock from. */
export type StockState = "IN_STOCK" | "LOW" | "SOLD_OUT" | "UNKNOWN";

export interface CutView {
  id: number;
  cut: CutKey;
  pricePerKgPaise: number;
  yieldPercent: number;
  servesMin: number;
  servesMax: number;
  pieces: number | null;
  /** Largest net weight (g) orderable right now from this store's stock, 0 if sold out. */
  maxNetG: number;
  available: boolean; // at least a 250 g pack can be fulfilled
  /** This cut's own picture; null means the product's picture is shown. */
  images: ImageSet | null;
}

export interface ProductView {
  id: number;
  slug: string;
  name: string;
  category: CategoryKey;
  /** The category's name as the admin wrote it (D-202). */
  categoryName: string;
  description: string;
  imageUrl: string | null;
  imageAlt: string | null;
  /** The product picture in its three sizes; null means the drawing is shown. */
  images: ImageSet | null;
  tags: TagKey[];
  cuts: CutView[];
  fromPricePerKgPaise: number;
  availableGrossG: number;
  stockState: StockState;
  origin: string | null;
  /** When today's batch landed; null if nothing landed today or no store is chosen. */
  landedAt: Date | null;
  /** Net kg a customer can still order, from the best-yield cut (what the board shows as "left today"). */
  leftNetG: number;
  /** 0 to 100: stock left against today's starting stock. */
  leftPct: number;
}

export interface ProductFilters {
  q?: string;
  category?: CategoryKey;
  tag?: TagKey;
  cut?: CutKey;
  inStockOnly?: boolean;
  maxPricePerKgRupees?: number;
  sort?: "name" | "price-asc" | "price-desc" | "landed";
}
