import HomeView from "@/frontend/views/HomeView";
import { getCurrentUser } from "@/backend/auth/session";
import { homeCategories } from "@/backend/services/categories";
import { listProducts } from "@/backend/services/catalogue";
import { getSlotDays } from "@/backend/services/slots";
import { getStoreChoice } from "@/backend/services/store";
import { isCategory } from "@/shared/labels";
import type { HomeCategory } from "@/shared/types/categories";
import type { ProductView } from "@/shared/types/catalogue";
import type { SlotDays } from "@/shared/types/slots";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const category = typeof sp.category === "string" && isCategory(sp.category) ? sp.category : null;

  let storeName: string | null = null;
  let products: ProductView[] = [];
  let slots: SlotDays | null = null;
  let dbDown = false;
  let categories: HomeCategory[] = [];
  try {
    const { store } = await getStoreChoice();
    storeName = store?.name ?? null;
    products = await listProducts(store, { sort: "landed" });
    if (store) slots = await getSlotDays(store.id);
    categories = await homeCategories(products).catch(() => []); // the page never breaks over the category photos
  } catch {
    dbDown = true;
  }
  return <HomeView storeName={storeName} slots={slots} products={products} selectedCategory={category} dbDown={dbDown} loggedIn={Boolean(await getCurrentUser())} categories={categories} />;
}
