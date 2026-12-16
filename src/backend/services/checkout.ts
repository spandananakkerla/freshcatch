import { TRACKING_MODE } from "@/backend/config";
import { getCartView } from "@/backend/services/cart";
import { prisma } from "@/backend/db/client";
import { haversineKm } from "@/backend/services/geo";
import { getGstRates } from "@/backend/services/gst";
import { getGlobalSlotCapacity } from "@/backend/services/slot-capacity";
import { addressInArea } from "@/shared/rules/area";
import { resolveCapacity } from "@/shared/rules/capacity";
import { normalisePhone } from "@/shared/rules/phone";
import { cardOutcome, expiryValid, luhnValid, onlyDigits } from "@/shared/rules/payment";
import type { CheckoutInput } from "@/backend/validation/checkout";
import { getSlotDays } from "@/backend/services/slots";
import { StockShortError, reserveStock } from "@/backend/services/stock";
import { addDays, istToday } from "@/shared/rules/time";
import { grossForNetG, linePricePaise } from "@/shared/rules/weights";

export class CheckoutError extends Error {
  constructor(public code: string, message: string, public status = 400) {
    super(message);
  }
}

const outOfAreaText = (city: string) =>
  `This address is outside our ${city} delivery area. Please use an address in ${city}, or switch to the store for your city.`;

interface StoreLite {
  id: number;
  city: string;
  slotCapacity: number | null;
  lat: number;
  lng: number;
  serviceRadiusKm: number;
  deliveryFeePaise: number;
  minOrderPaise: number;
}

export async function placeOrder(userId: number, store: StoreLite, input: CheckoutInput): Promise<{ orderId: number }> {
  // 1. Cart must be valid for this store right now.
  const cart = await getCartView(userId, store);
  if (cart.lines.length === 0) throw new CheckoutError("EMPTY_CART", "Your cart is empty.");
  // Stock is only checked now for today's delivery. A scheduled order (tomorrow) is covered by tomorrow's stock (D-075).
  const scheduled = input.slotDay === "tomorrow";
  const blocking = cart.lines.some((l) => (scheduled ? l.issue === "UNAVAILABLE" : l.issue));
  if (blocking) throw new CheckoutError("STOCK_CHANGED", "Some items are sold out or low in stock. Please review your cart.", 409);
  if (cart.totals.shortfallPaise > 0) throw new CheckoutError("BELOW_MIN", "Your order is below the store's minimum order value.");

  // 2. Slot must be open.
  const today = istToday();
  const slotDate = scheduled ? addDays(today, 1) : today;
  const days = await getSlotDays(store.id);
  const slot = days.days.find((d) => d.key === input.slotDay)?.slots.find((s) => s.templateId === input.slotTemplateId);
  if (!slot) throw new CheckoutError("SLOT_INVALID", "Please choose a delivery slot.");
  if (slot.status !== "OPEN") throw new CheckoutError("SLOT_UNAVAILABLE", "That slot is no longer available. Please choose another.", 409);

  // 3. Payment (fake). The card number is checked here and never stored. Declined means nothing is reserved.
  const pay = input.payment;
  let provider: string | null = null;
  let last4: string | null = null;
  if (pay.method === "CARD") {
    const digits = onlyDigits(pay.cardNumber);
    if (!luhnValid(digits)) throw new CheckoutError("CARD_INVALID", "That card number does not look right.");
    if (!expiryValid(pay.expiry)) throw new CheckoutError("CARD_INVALID", "That card has expired or the date is not valid (use MM/YY).");
    const outcome = cardOutcome(digits);
    if (!outcome.ok) throw new CheckoutError("PAYMENT_DECLINED", outcome.reason, 402);
    last4 = outcome.last4;
    provider = "CARD";
  } else if (pay.method === "WALLET") provider = pay.provider;
  else if (pay.method === "NETBANKING") provider = pay.bank;

  const gst = await getGstRates(); // the rates this order is placed under
  const phone = normalisePhone(input.phone)!; // already checked by the request validation
  // 4. Delivery address. The address decides whether this store can serve the order (D-088).
  const inArea = (a: { city: string; lat?: number | null; lng?: number | null }) =>
    addressInArea({
      distanceKm: a.lat != null && a.lng != null ? haversineKm(a.lat, a.lng, store.lat, store.lng) : null,
      addressCity: a.city,
      storeCity: store.city,
      radiusKm: store.serviceRadiusKm,
    });
  let addressId: number;
  if ("id" in input.address) {
    const a = await prisma.address.findFirst({ where: { id: input.address.id, userId } });
    if (!a) throw new CheckoutError("ADDRESS_INVALID", "Choose a saved address or enter a new one.");
    addressId = a.id;
    if (a.phone !== phone) await prisma.address.update({ where: { id: a.id }, data: { phone } });
    if (!inArea(a)) throw new CheckoutError("OUT_OF_AREA", outOfAreaText(store.city));
  } else {
    const a = input.address;
    if (!inArea(a)) throw new CheckoutError("OUT_OF_AREA", outOfAreaText(store.city));
    // The same address typed again is reused, not saved twice.
    const same = await prisma.address.findFirst({ where: { userId, line1: a.line1, city: a.city, pincode: a.pincode, area: a.area || null } });
    const count = same ? 1 : await prisma.address.count({ where: { userId } });
    const created = same ?? await prisma.address.create({ data: { userId, label: a.label, line1: a.line1, area: a.area || null, city: a.city, pincode: a.pincode, lat: a.lat ?? null, lng: a.lng ?? null, phone, isDefault: count === 0 } });
    addressId = created.id;
    if (same && same.phone !== phone) await prisma.address.update({ where: { id: same.id }, data: { phone } });
  }
  // The first number a customer gives becomes their account number.
  await prisma.user.updateMany({ where: { id: userId, phone: null }, data: { phone } });

  // 5. One atomic step: slot place, stock, order, payment, empty the cart. Any failure undoes all of it.
  const orderId = await prisma.$transaction(
    async (tx) => {
      const c = await tx.cart.findUnique({ where: { userId } });
      if (!c) throw new CheckoutError("EMPTY_CART", "Your cart is empty.");
      // Guards against a double click or two tabs: only one request can take the cart's items.
      const removed = await tx.cartItem.deleteMany({ where: { cartId: c.id } });
      if (removed.count !== cart.lines.length) throw new CheckoutError("CART_CHANGED", "Your cart changed. Please review it and try again.", 409);

      const template = await tx.slotTemplate.findUniqueOrThrow({ where: { id: slot.templateId } });
      const inst = await tx.slotInstance.upsert({
        where: { templateId_date: { templateId: template.id, date: slotDate } },
        create: { templateId: template.id, date: slotDate, capacity: resolveCapacity(template.capacity, store.slotCapacity, await getGlobalSlotCapacity()).value },
        update: {},
      });
      const placed = await tx.$executeRaw`UPDATE "SlotInstance" SET "bookedCount" = "bookedCount" + 1 WHERE "id" = ${inst.id} AND "bookedCount" < "capacity"`;
      if (placed !== 1) throw new CheckoutError("SLOT_UNAVAILABLE", "That slot just filled up. Please choose another.", 409);

      const order = await tx.order.create({
        data: {
          userId,
          darkStoreId: store.id,
          addressId,
          slotInstanceId: inst.id,
          status: "PLACED",
          subtotalPaise: cart.totals.subtotalPaise,
          deliveryFeePaise: cart.totals.deliveryFeePaise,
          totalPaise: cart.totals.totalPaise,
          gstItemsPercent: gst.itemsPercent,
          gstFeesPercent: gst.feesPercent,
          paymentMethod: pay.method,
          isDemo: TRACKING_MODE === "demo",
          stockPending: scheduled,
        },
      });

      // One order item per pack, so the butcher packs and weighs each pack on its own.
      for (const line of cart.lines) {
        for (let i = 0; i < line.qty; i++) {
          const gross = grossForNetG(line.netG, line.yieldPercent);
          const item = await tx.orderItem.create({
            data: {
              orderId: order.id,
              productCutId: line.productCutId,
              productName: line.name,
              cutName: line.cutName,
              pricePerKgPaise: line.pricePerKgPaise,
              yieldPercent: line.yieldPercent,
              orderedNetG: line.netG,
              reservedGrossG: gross,
              linePaise: linePricePaise(line.pricePerKgPaise, line.netG),
              cleaningFeePaise: line.cleaning ? cart.cleaningFeePaise : 0,
            },
          });
          if (scheduled) continue; // reserved later, when the delivery day's stock arrives
          let taken;
          try {
            taken = await reserveStock(tx, store.id, line.productId, gross, today);
          } catch (e) {
            if (e instanceof StockShortError) throw new CheckoutError("STOCK_CHANGED", "Some items just sold out or are low in stock. Please review your cart.", 409);
            throw e;
          }
          await tx.stockMovement.createMany({
            data: taken.map((t) => ({ batchId: t.batchId, type: "RESERVE" as const, grams: t.grams, reason: `Order #${order.id}`, orderItemId: item.id, byUserId: userId })),
          });
        }
      }

      await tx.payment.create({
        data: {
          orderId: order.id,
          method: pay.method,
          provider,
          status: pay.method === "COD" ? "PENDING" : "SUCCESS",
          last4,
          fakeTxnId: pay.method === "COD" ? null : `TEST-${order.id}-${Date.now().toString(36).toUpperCase()}`,
          amountPaise: cart.totals.totalPaise,
        },
      });
      await tx.orderEvent.create({
        data: { orderId: order.id, status: "PLACED", source: "SYSTEM", note: `${scheduled ? "Scheduled for tomorrow. " : ""}${pay.method === "COD" ? "Order placed. Pay on delivery." : "Order placed. Payment received."}` },
      });
      return order.id;
    },
    { timeout: 30_000, maxWait: 10_000 },
  );
  return { orderId };
}
