export type OrderStatusKey = "PLACED" | "CONFIRMED" | "PACKING" | "PACKED" | "OUT_FOR_DELIVERY" | "DELIVERED" | "CANCELLED";

export const STATUS_LABEL: Record<OrderStatusKey, string> = {
  PLACED: "Placed",
  CONFIRMED: "Confirmed",
  PACKING: "Packing",
  PACKED: "Packed",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

export const STATUS_STEPS: OrderStatusKey[] = ["PLACED", "CONFIRMED", "PACKING", "PACKED", "OUT_FOR_DELIVERY", "DELIVERED"];

export const STATUS_HINT: Record<OrderStatusKey, string> = {
  PLACED: "We have your order.",
  CONFIRMED: "The store has accepted it.",
  PACKING: "Your items are being cut and packed.",
  PACKED: "Packed and waiting for the rider.",
  OUT_FOR_DELIVERY: "On its way to you.",
  DELIVERED: "Delivered. Enjoy.",
  CANCELLED: "This order was cancelled.",
};

export const PAYMENT_LABEL: Record<string, string> = { CARD: "Card", WALLET: "Wallet", NETBANKING: "Netbanking", COD: "Cash on delivery" };
export const PROVIDER_LABEL: Record<string, string> = { GPAY: "Google Pay", PHONEPE: "PhonePe", PAYTM: "Paytm", BHIM: "BHIM" };
