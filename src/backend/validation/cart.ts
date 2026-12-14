import { z } from "zod";
import { MAX_QTY_PER_LINE } from "@/shared/rules/limits";
import { PACK_SIZES_G, isPackSize } from "@/shared/rules/weights";

export const addToCartSchema = z.object({
  productCutId: z.number().int().positive(),
  netG: z.number().int().refine(isPackSize, `Choose ${PACK_SIZES_G.join(", ")} g`),
  qty: z.number().int().min(1).max(MAX_QTY_PER_LINE).default(1),
  cleaning: z.boolean().default(false),
});

export const updateCartItemSchema = z.object({
  itemId: z.number().int().positive(),
  qty: z.number().int().min(1).max(MAX_QTY_PER_LINE).optional(),
  cleaning: z.boolean().optional(),
});

export const removeCartItemSchema = z.object({ itemId: z.number().int().positive() });
