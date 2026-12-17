import { z } from "zod";
import { parseRupeesToPaise } from "@/lib/money";

/** Rupee string -> integer paise, with a friendly validation message. */
export const rupeeField = z
  .string()
  .trim()
  .min(1, "Amount is required")
  .transform((value, ctx) => {
    const paise = parseRupeesToPaise(value);
    if (paise === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Enter a valid amount, e.g. 120.50",
      });
      return z.NEVER;
    }
    return paise;
  });

/** Non-negative decimal quantity with at most three decimals (kg, litres). */
export const quantityField = z
  .string()
  .trim()
  .regex(/^\d+(\.\d{1,3})?$/, "Enter a valid quantity (up to 3 decimals)")
  .transform(Number)
  .refine((value) => value > 0, "Quantity must be greater than zero");

/** Optional text: empty string becomes null. */
export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use at most ${max} characters`)
    .optional()
    .transform((value) => (value ? value : null));

export const optionalUuid = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value ? value : null))
  .refine(
    (value) => value === null || /^[0-9a-fA-F-]{36}$/.test(value),
    "Invalid selection",
  );
