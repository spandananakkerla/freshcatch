import assert from "node:assert/strict";
import test from "node:test";
import { filterProducts, filtersFromParams, isFiltered, paramsFromFilters, EMPTY_FILTERS } from "./product-filter";
import type { ProductView } from "../types/catalogue";

const p = (id: number, name: string, category: ProductView["category"], from: number, o: Partial<ProductView> = {}): ProductView => ({
  id, slug: name.toLowerCase(), name, category, categoryName: category, description: `${name} description`, imageUrl: null, imageAlt: null, images: null, tags: [],
  cuts: [{ id: id * 10, cut: "WHOLE", pricePerKgPaise: from, yieldPercent: 70, servesMin: 2, servesMax: 3, pieces: null, maxNetG: 1000, available: true, images: null }],
  fromPricePerKgPaise: from, availableGrossG: 5000, stockState: "IN_STOCK", origin: null, landedAt: null, leftNetG: 3000, leftPct: 60, ...o,
});
const all = [
  p(1, "Rohu", "FISH", 24000, { tags: ["CURRY"] }),
  p(2, "Broiler", "CHICKEN", 22000, { tags: ["CURRY", "GRILL_BBQ"], cuts: [{ id: 20, cut: "BONELESS", pricePerKgPaise: 39000, yieldPercent: 58, servesMin: 2, servesMax: 3, pieces: null, maxNetG: 0, available: false, images: null }] }),
  p(3, "Goat Mutton", "MUTTON", 78000, { stockState: "SOLD_OUT", landedAt: new Date("2026-12-16T00:30:00Z") }),
];

test("category, tag, cut, stock and price narrow the list", () => {
  assert.deepEqual(filterProducts(all, { ...EMPTY_FILTERS, category: "FISH" }).map((x) => x.name), ["Rohu"]);
  assert.deepEqual(filterProducts(all, { ...EMPTY_FILTERS, tag: "GRILL_BBQ" }).map((x) => x.name), ["Broiler"]);
  assert.deepEqual(filterProducts(all, { ...EMPTY_FILTERS, cut: "BONELESS" }).map((x) => x.name), ["Broiler"]);
  assert.deepEqual(filterProducts(all, { ...EMPTY_FILTERS, inStockOnly: true }).map((x) => x.name), ["Broiler", "Rohu"]);
  assert.deepEqual(filterProducts(all, { ...EMPTY_FILTERS, maxPrice: 230 }).map((x) => x.name), ["Broiler"]);
});

test("search matches name or description, ignoring case", () => {
  assert.deepEqual(filterProducts(all, { ...EMPTY_FILTERS, q: " MUTTON " }).map((x) => x.name), ["Goat Mutton"]);
  assert.deepEqual(filterProducts(all, { ...EMPTY_FILTERS, q: "zzz" }), []);
});

test("sorting", () => {
  assert.deepEqual(filterProducts(all, { ...EMPTY_FILTERS, sort: "price-asc" }).map((x) => x.name), ["Broiler", "Rohu", "Goat Mutton"]);
  assert.deepEqual(filterProducts(all, { ...EMPTY_FILTERS, sort: "price-desc" }).map((x) => x.name), ["Goat Mutton", "Rohu", "Broiler"]);
  assert.equal(filterProducts(all, { ...EMPTY_FILTERS, sort: "landed" })[0].name, "Goat Mutton");
  assert.deepEqual(filterProducts(all, EMPTY_FILTERS).map((x) => x.name), ["Broiler", "Goat Mutton", "Rohu"]);
});

test("filters survive a round trip through the web address, and bad values are ignored", () => {
  const f = { q: "rohu", category: "FISH" as const, tag: "CURRY" as const, cut: "WHOLE" as const, inStockOnly: true, maxPrice: 300, sort: "price-asc" as const };
  assert.deepEqual(filtersFromParams(new URLSearchParams(paramsFromFilters(f))), f);
  assert.deepEqual(JSON.parse(JSON.stringify(filtersFromParams(new URLSearchParams("category=not a key&sort=zzz&max=-5&tag=x")))), EMPTY_FILTERS); // JSON drops the unset (undefined) keys
  assert.equal(filtersFromParams(new URLSearchParams("category=FARM_EGGS")).category, "FARM_EGGS", "a new category from the admin is a valid filter");
  assert.equal(paramsFromFilters(EMPTY_FILTERS), "");
  assert.equal(isFiltered(EMPTY_FILTERS), false);
  assert.equal(isFiltered({ ...EMPTY_FILTERS, q: "a" }), true);
});
