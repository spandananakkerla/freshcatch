import { z } from "zod";
import { slugify } from "@/shared/rules/catalogue";
import { gstinProblem } from "@/shared/rules/gst";
import { landingTimeProblem } from "@/shared/rules/landing-times";

const category = z.string().regex(/^[A-Z][A-Z0-9_]{1,29}$/, "Choose a category"); // it must exist and be switched on: checked in the service (D-202)
const cut = z.enum(["WHOLE", "CURRY_CUT", "BONELESS", "WHOLE_SKIN_ON", "WHOLE_SKIN_OFF"]);
const tag = z.enum(["BIRYANI", "CURRY", "GRILL_BBQ", "HIGH_PROTEIN_KETO"]);

export const productSchema = z.object({
  name: z.string().trim().min(2, "Enter the product name").max(80),
  slug: z.string().trim().max(60).optional().transform((v) => (v ? slugify(v) : undefined)),
  category,
  imageId: z.number().int().positive().nullable().optional(),
  imageUrl: z.string().trim().max(300).refine((v) => v === "" || (/^\/[\w\-./]+$/.test(v) && !v.includes("..")) || /^https:\/\/(images\.unsplash\.com|images\.pexels\.com)\/\S+$/.test(v), "Use a file in /products (like /products/hilsa-fish.jpg) or a link from images.unsplash.com or images.pexels.com.").optional(),
  description: z.string().trim().min(10, "Write a short description (at least 10 characters)").max(600),
  active: z.boolean(),
  usualLandingTime: z.string().trim().refine((t) => landingTimeProblem(t) === null, "Enter the usual landing time like 06:15.").optional(),
  tags: z.array(tag).max(4),
  cuts: z.array(z.object({
    cut,
    pricePerKgPaise: z.number().int(),
    yieldPercent: z.number().int(),
    servesMin: z.number().int().min(1).max(20),
    servesMax: z.number().int().min(1).max(20),
    imageId: z.number().int().positive().nullable().optional(),
    active: z.boolean(),
  })).min(1, "Add at least one cut").max(5),
});
export type ProductInput = z.infer<typeof productSchema>;

export const receiveStockSchema = z.object({
  productId: z.number().int().positive(),
  grams: z.number().int().min(100, "Enter at least 0.1 kg").max(500_000, "That is more than 500 kg: please check"),
  origin: z.string().trim().max(80).optional(),
  supplier: z.string().trim().max(80).optional(),
  costPerKgPaise: z.number().int().min(0, "The cost cannot be negative").max(1_000_000, "That cost per kg is too high: please check").optional(),
  landedTime: z.string().trim().refine((t) => landingTimeProblem(t) === null, "Enter the landing time like 06:15.").optional(),
});

export const adjustStockSchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("WASTE"), batchId: z.number().int().positive(), grams: z.number().int().min(1), reason: z.string().trim().min(3, "Give a reason").max(120) }),
  z.object({ mode: z.literal("CORRECT"), batchId: z.number().int().positive(), newOnHandG: z.number().int().min(0).max(500_000), reason: z.string().trim().min(3, "Give a reason").max(120) }),
]);

export const orderStatusSchema = z.object({
  status: z.enum(["CONFIRMED", "PACKING", "PACKED", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"]),
  note: z.string().trim().max(200).optional(),
});

export const adminStoreSchema = z.object({ storeId: z.number().int().positive() });

const cap = z.number("Enter a whole number from 1 to 200").int("Enter a whole number from 1 to 200").min(1, "Enter a whole number from 1 to 200").max(200, "Enter a whole number from 1 to 200");
export const settingsSchema = z.object({
  global: z.object({
    slotCapacity: cap,
    cleaningFeePaise: z.number().int().min(0, "The cleaning fee cannot be negative").max(50_000, "That cleaning fee is too high"),
    gstItemsPercent: z.number("Enter the GST on food items as a percentage").min(0, "GST cannot be negative").max(40, "GST cannot be more than 40 percent"),
    gstFeesPercent: z.number("Enter the GST on fees as a percentage").min(0, "GST cannot be negative").max(40, "GST cannot be more than 40 percent"),
  }).optional(),
  store: z.object({
    slotCapacity: cap.nullable(),
    deliveryFeePaise: z.number().int().min(0, "The delivery fee cannot be negative").max(50_000, "That delivery fee is too high"),
    minOrderPaise: z.number().int().min(0, "The minimum order cannot be negative").max(500_000, "That minimum order is too high"),
    gstin: z.string().trim().nullable().refine((v) => v === null || v === "" || gstinProblem(v) === null, "The GSTIN does not look right: it has 15 characters, like 36ABCDE1234F1Z5, and a correct last character."),
    serviceRadiusKm: z.number("Enter the delivery radius in km").min(1, "The delivery radius must be at least 1 km").max(200, "The delivery radius cannot be more than 200 km"),
  }).optional(),
  jinn: z.object({
    enabled: z.boolean(),
    guestAccess: z.boolean(),
    perMin: z.number("Enter messages per minute").int("Enter a whole number").min(1, "At least 1 message per minute").max(100, "No more than 100 messages per minute"),
    perDay: z.number("Enter messages per day").int("Enter a whole number").min(1, "At least 1 message per day").max(5000, "No more than 5000 messages per day"),
    aiEnabled: z.boolean().optional(),
    aiDailyCapUsd: z.number("Enter the daily AI cap in US dollars").min(0, "The cap cannot be negative").max(50, "The cap cannot be more than 50 US dollars").optional(),
  }).optional(),
  slots: z.array(z.object({ id: z.number().int().positive(), capacity: cap.nullable(), cutoffMinutes: z.number().int().min(0, "The cutoff cannot be negative").max(720, "The cutoff cannot be more than 12 hours"), active: z.boolean().optional() })).max(20).optional(),
  newSlot: z.object({ start: z.string().regex(/^\d{2}:\d{2}$/, "Choose a start time"), end: z.string().regex(/^\d{2}:\d{2}$/, "Choose an end time"), cutoffMinutes: z.number().int().min(0, "The cutoff cannot be negative").max(720, "The cutoff cannot be more than 12 hours"), capacity: cap.nullable() }).optional(),
});
export type SettingsInput = z.infer<typeof settingsSchema>;
