import { z } from "zod";

const coordinates = z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) });

// Either the browser's coordinates ("Use my location") or a typed city / pincode.
export const locationSchema = z.union([coordinates, z.object({ query: z.string().trim().min(2).max(60) })]);

// Reverse lookup for the address form: coordinates only.
export const geocodeSchema = coordinates;

export const storeChoiceSchema = z.object({ storeId: z.number().int().positive() });
