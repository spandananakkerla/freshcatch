import { z } from "zod";
import { BANKS, WALLET_PROVIDERS } from "@/shared/rules/payment";
import { normalisePhone } from "@/shared/rules/phone";

const newAddress = z.object({
  label: z.string().trim().max(20, "Keep the address name to 20 characters.").transform((v) => v || "Home").default("Home"), // empty means Home
  line1: z.string().trim().min(3, "Enter your house or street address").max(120),
  area: z.string().trim().max(80).optional(),
  city: z.string().trim().min(2, "Enter your city").max(60),
  pincode: z.string().trim().regex(/^\d{6}$/, "Enter a 6-digit pincode"),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
});

export const checkoutSchema = z.object({
  address: z.union([z.object({ id: z.number().int().positive() }), newAddress]),
  phone: z.string("Enter a 10-digit mobile number for the delivery").trim().refine((v) => normalisePhone(v) !== null, "Enter a 10-digit mobile number for the delivery"),
  slotDay: z.enum(["today", "tomorrow"]),
  slotTemplateId: z.number().int().positive(),
  payment: z.discriminatedUnion("method", [
    z.object({
      method: z.literal("CARD"),
      name: z.string().trim().min(2, "Enter the name on the card").max(60),
      cardNumber: z.string().max(30),
      expiry: z.string().max(7),
      cvv: z.string().regex(/^\d{3,4}$/, "Enter the 3 or 4 digit CVV"),
    }),
    z.object({ method: z.literal("WALLET"), provider: z.enum(WALLET_PROVIDERS) }),
    z.object({ method: z.literal("NETBANKING"), bank: z.enum(BANKS) }),
    z.object({ method: z.literal("COD") }),
  ]),
});
export type CheckoutInput = z.infer<typeof checkoutSchema>;
