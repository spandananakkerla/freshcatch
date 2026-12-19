// What the dashboard charts and metrics show (D-191). Money in paise, weights in grams.
export interface InsightRow { name: string; value: number; extra?: string }
export interface Insights {
  days: number;
  storeNames: string[];
  summary: {
    orders: number; revenuePaise: number; aovPaise: number; cancelled: number; cancelledPaise: number;
    itemsSold: number; netGrams: number; customers: number; newCustomers: number; deliveryFeesPaise: number;
    orders7d: number; revenue7d: number; cancelRatePct: number;
  };
  daily: Array<{ date: string; label: string; orders: number; revenuePaise: number }>;
  byStatus: InsightRow[];
  payments: InsightRow[];
  slots: InsightRow[];
  topProducts: Array<{ name: string; category: string; kg: number; revenuePaise: number; orders: number }>;
  categories: InsightRow[];
  cancelReasons: InsightRow[];
  stores: InsightRow[];
  tickets: { byStatus: InsightRow[]; open: number; total: number };
  reviews: { count: number; average: number | null };
  wasteGrams: number;
  ai: { calls: number; costMicroUsd: number; turns: number; basic: number; replaced: number } | null;
}
