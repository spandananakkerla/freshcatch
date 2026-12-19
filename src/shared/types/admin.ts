import type { CategoryKey, CutKey, TagKey } from "../labels";
import type { OrderStatusKey } from "../order-labels";
import type { OrderDetail } from "./orders";

// Data shapes for the admin portal. The backend produces them and the frontend renders them.

export interface AdminStore { id: number; name: string; city: string }
/** `permissions` are keys from src/shared/rules/permissions.ts: what this admin may do in their stores (D-190). */
export interface AdminContext { stores: AdminStore[]; current: AdminStore | null; roleName: string; isOwner: boolean; permissions: string[] }

export interface AdminCutRow { id: number; cut: CutKey; pricePerKgPaise: number; yieldPercent: number; servesMin: number; servesMax: number; active: boolean; imageId: number | null }
export interface AdminProductRow { id: number; slug: string; name: string; category: CategoryKey; categoryName: string; active: boolean; cuts: AdminCutRow[] }
export interface AdminProductDetail extends AdminProductRow { description: string; imageUrl: string | null; imageId: number | null; tags: TagKey[]; usualLandingTime: string }

export interface AdminBatchRow { id: number; origin: string | null; supplier: string | null; landedAt: Date | null; grossReceived: number; onHandG: number; reservedG: number; costPerKgPaise: number | null; costEstimated: boolean }
export interface AdminStockRow {
  productId: number;
  name: string;
  category: CategoryKey;
  categoryName: string;
  onHandG: number;
  reservedG: number;
  freeG: number;
  boardNetG: number; // what the Catch Board shows for this product: free stock x the best cut's yield (net of trimming)
  usualLandingTime: string; // "HH:MM" IST, set in the product form
  lastOrigin: string | null; // the origin of this product's latest lot at this store that had one; starts the Add stock form
  lastCostPerKgPaise: number | null; // the cost of the latest real (not estimated) lot; only for roles with costs.view (D-200)
  stockValuePaise: number | null; // what the stock in store cost, from the lots with a cost; only for roles with costs.view
  tomorrowDemandG: number; // gross grams that orders scheduled for a later day will need
  targetG: number | null; // the store's usual daily target
  batches: AdminBatchRow[];
}

export interface AdminOrderRow {
  id: number;
  storeName: string;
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
  openTickets: number;
  customers: number;
  newCustomers7d: number;
  needsAttention: number;
  slotFill: { label: string; booked: number; capacity: number }[];
  lowStock: { name: string; freeG: number }[];
  noStockToday: string[]; // products with no stock entered today
  week: { label: string; orders: number; cancelled: number; revenuePaise: number }[]; // the last 7 days by delivery day, oldest first, today last
}

// Slots and settings (D-108)
export interface AdminSlotSetting { id: number; start: string; end: string; label: string; cutoffMinutes: number; capacity: number | null; active: boolean }
export interface JinnSettings { enabled: boolean; guestAccess: boolean; perMin: number; perDay: number; rateMode: "demo" | "live"; aiEnabled: boolean; aiDailyCapUsd: number; aiSpentTodayUsd: number; aiPaused: boolean }
export interface AdminSettings {
  jinn: JinnSettings;
  global: { slotCapacity: number | null; cleaningFeePaise: number; gstItemsPercent: number; gstFeesPercent: number };
  store: { id: number; name: string; openTime: string; closeTime: string; slotCapacity: number | null; deliveryFeePaise: number; minOrderPaise: number; serviceRadiusKm: number; gstin: string | null };
  slots: AdminSlotSetting[];
}

// Customers (D-168)
export interface AdminCustomerRow { id: number; name: string; email: string; phone: string | null; joined: Date; orders: number; spentPaise: number; lastOrderAt: Date | null; openTickets: number }
export interface AdminCustomerDetail extends AdminCustomerRow {
  addresses: number;
  cancelled: number;
  recentOrders: { id: number; createdAt: Date; status: string; totalPaise: number; storeName: string; storeId: number }[];
  tickets: { id: number; summary: string; status: string; createdAt: Date }[];
}

/** One line of the admin Activity log: who changed what, in words, with the values before and after (D-187). */
export interface AdminAuditRow {
  id: number;
  at: string; // ISO time
  actor: string;
  action: string;
  label: string; // "Stock received"
  what: string; // "Order #413"
  link: string | null;
  changes: Array<{ field: string; from: string | null; to: string | null }>;
}

/** One admin account on the Team page (D-189). */
export interface AdminTeamRow { id: number; name: string; email: string; role: string; roleName: string; active: boolean; storeIds: number[]; joined: Date }
/** A role as shown on the Roles screen. `ref` is "owner", "manager" ... or "custom:7". */
export interface AdminRoleRow { ref: string; name: string; description: string; system: boolean; permissions: string[]; members: number }
export interface AdminTeamData { members: AdminTeamRow[]; stores: AdminStore[]; roles: AdminRoleRow[] }
