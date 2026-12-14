import { z } from "zod";
import { slugify } from "@/shared/rules/catalogue";

const category = z.enum(["CHICKEN", "MUTTON", "FISH", "PRAWNS"]);
const cut = z.enum(["WHOLE", "CURRY_CUT", "BONELESS", "WHOLE_SKIN_ON", "WHOLE_SKIN_OFF"]);
const tag = z.enum(["BIRYANI", "CURRY", "GRILL_BBQ", "HIGH_PROTEIN_KETO"]);

export const productSchema = z.object({
  name: z.string().trim().min(2, "Enter the product name").max(80),
  slug: z.string().trim().max(60).optional().transform((v) => (v ? slugify(v) : undefined)),
  category,
  description: z.string().trim().min(10, "Write a short description (at least 10 characters)").max(600),
  active: z.boolean(),
  tags: z.array(tag).max(4),
  cuts: z.array(z.object({
    cut,
    pricePerKgPaise: z.number().int(),
    yieldPercent: z.number().int(),
    servesMin: z.number().int().min(1).max(20),
    servesMax: z.number().int().min(1).max(20),
    active: z.boolean(),
  })).min(1, "Add at least one cut").max(5),
});
export type ProductInput = z.infer<typeof productSchema>;

export const receiveStockSchema = z.object({
  productId: z.number().int().positive(),
  grams: z.number().int().min(100, "Enter at least 0.1 kg").max(500_000, "That is more than 500 kg: please check"),
  origin: z.string().trim().max(80).optional(),
  supplier: z.string().trim().max(80).optional(),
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
