import type { CategoryKey, CutKey, TagKey } from "../labels";
import type { OrderStatusKey } from "../order-labels";
import type { OrderDetail } from "./orders";

// Data shapes for the admin portal. The backend produces them and the frontend renders them.

export interface AdminStore { id: number; name: string; city: string }
export interface AdminContext { stores: AdminStore[]; current: AdminStore | null }

export interface AdminCutRow { id: number; cut: CutKey; pricePerKgPaise: number; yieldPercent: number; servesMin: number; servesMax: number; active: boolean }
export interface AdminProductRow { id: number; slug: string; name: string; category: CategoryKey; active: boolean; cuts: AdminCutRow[] }
export interface AdminProductDetail extends AdminProductRow { description: string; tags: TagKey[] }

export interface AdminBatchRow { id: number; origin: string | null; supplier: string | null; landedAt: Date | null; grossReceived: number; onHandG: number; reservedG: number }
export interface AdminStockRow {
  productId: number;
  name: string;
  category: CategoryKey;
  onHandG: number;
  reservedG: number;
  freeG: number;
  tomorrowDemandG: number; // gross grams that orders scheduled for a later day will need
  targetG: number | null; // the store's usual daily target
  batches: AdminBatchRow[];
}

export interface AdminOrderRow {
  id: number;
  createdAt: Date;
  customer: string;
  status: OrderStatusKey;
  slotLabel: string;
  slotDate: Date;
  totalPaise: number;
  packs: number;
  scheduled: boolean;
  needsAttention: boolean;
}

export interface AdminOrderDetail extends OrderDetail {
  customer: { name: string; email: string; phone: string | null };
  stockPending: boolean;
  slotDay: Date;
  /** Statuses the admin may move this order to right now, with the reason when blocked. */
  nextStatus: OrderStatusKey | null;
  nextBlockedReason: string | null;
  canCancel: boolean;
}

export interface DashboardData {
  todayByStatus: Partial<Record<OrderStatusKey, number>>;
  todayTotal: number;
  todayRevenuePaise: number;
  scheduledTomorrow: number;
  needsAttention: number;
  slotFill: { label: string; booked: number; capacity: number }[];
  lowStock: { name: string; freeG: number }[];
  noStockToday: string[]; // products with no stock entered today
}
