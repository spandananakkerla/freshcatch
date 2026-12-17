import type { CategoryKey } from "../labels";
import type { GstLine, GstTotals } from "../rules/gst";
import type { OrderStatusKey } from "../order-labels";

// Data shapes for order history and order detail. The backend shapes them, the frontend renders them.

export interface OrderSummary {
  id: number;
  createdAt: Date;
  storeName: string;
  status: OrderStatusKey;
  /** Delivery day when the order is scheduled for a later day, otherwise null. */
  scheduledFor: Date | null;
  /** The delivery day (a calendar date stored as UTC midnight) and the slot, for every order. */
  deliveryDate: Date;
  slotText: string;
  totalPaise: number;
  itemNames: string[];
  packs: number;
}

export interface OrderItemGroup {
  name: string;
  category: CategoryKey;
  cutName: string;
  netG: number;
  packs: number;
  linePaise: number;
  cleaningPaise: number;
}

export interface OrderDetail {
  id: number;
  gstin: string | null; // the store's GST number
  gst: { lines: GstLine[]; totals: GstTotals; itemsPercent: number; feesPercent: number };
  createdAt: Date;
  isDemo: boolean;
  scheduled: boolean; // placed for a later day; its stock is reserved when that day's stock arrives
  needsAttention: boolean;
  storeName: string;
  status: OrderStatusKey;
  events: { status: OrderStatusKey; at: Date; note: string | null }[];
  items: OrderItemGroup[];
  itemsPaise: number; // weight prices only, cleaning shown separately
  cleaningPaise: number;
  deliveryFeePaise: number;
  totalPaise: number;
  payment: { method: string; provider: string | null; last4: string | null; status: string } | null;
  slotLabel: string; // "4–6 PM"
  slotDate: Date;
  address: { label: string; line1: string; area: string | null; city: string; pincode: string; phone: string | null };
}

export interface SavedAddress {
  id: number;
  label: string;
  line1: string;
  area: string | null;
  city: string;
  pincode: string;
  phone: string | null;
  isDefault: boolean;
}
