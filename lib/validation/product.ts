import { z } from "zod";
import { optionalText, optionalUuid, quantityField, rupeeField } from "@/lib/validation/common";

export const productSchema = z.object({
  name: z.string().trim().min(1, "Product name is required").max(200),
  sku: optionalText(64),
  barcode: optionalText(64),
  categoryName: optionalText(80),
  supplierId: optionalUuid,
  unit: z.string().trim().min(1, "Unit is required").max(16).default("pcs"),
  purchasePricePaise: rupeeField,
  sellingPricePaise: rupeeField,
  lowStockThreshold: z.coerce.number().min(0, "Cannot be negative").max(1_000_000),
  openingStock: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value ? value : "0"))
    .pipe(z.string().regex(/^\d+(\.\d{1,3})?$/, "Enter a valid quantity"))
    .transform(Number),
  description: optionalText(2000),
});

export type ProductInput = z.infer<typeof productSchema>;

export const stockAdjustSchema = z.object({
  productId: z.string().uuid(),
  delta: z
    .string()
    .trim()
    .regex(/^-?\d+(\.\d{1,3})?$/, "Enter a quantity (up to 3 decimals)")
    .transform(Number)
    .refine((value) => value !== 0, "Adjustment cannot be zero"),
  reason: z.string().trim().min(3, "Give a short reason").max(200),
  notes: optionalText(500),
  type: z.enum(["adjustment", "damage", "opening"]).default("adjustment"),
});

export { quantityField };
