"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { actionContext } from "@/lib/auth";
import { friendlyDbError } from "@/lib/validation/errors";

/**
 * Billing server action.
 *
 * The client sends product ids and quantities - NEVER prices.
 * create_sale() re-reads every price from the database, locks stock and
 * writes the bill atomically. The client id is the idempotency key.
 */

const salePayloadSchema = z.object({
  clientId: z.string().uuid(),
  customerId: z.string().uuid().nullable(),
  billDiscountPaise: z.number().int().min(0).max(10_000_000_000),
  notes: z.string().trim().max(500).optional(),
  /** Total shown to the customer; the server rejects a mismatch (offline sync). */
  expectedTotalPaise: z.number().int().min(0).optional(),
  items: z
    .array(
      z.object({
        productId: z.string().uuid(),
        quantity: z.number().positive().max(1_000_000),
        discountPaise: z.number().int().min(0).max(10_000_000_000),
      }),
    )
    .min(1)
    .max(200),
  payments: z
    .array(
      z.object({
        method: z.enum(["cash", "upi", "card", "bank_transfer", "other"]),
        amountPaise: z.number().int().positive().max(10_000_000_000),
        reference: z.string().trim().max(120).optional(),
      }),
    )
    .max(5),
});

export type SalePayload = z.input<typeof salePayloadSchema>;

export type CreateSaleResult =
  | { ok: true; saleId: string }
  | { ok: false; message: string; offline?: boolean };

export async function createSaleAction(payload: SalePayload): Promise<CreateSaleResult> {
  const guard = await actionContext("sales:create");
  if (!guard.ok) return { ok: false, message: guard.message };

  const parsed = salePayloadSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, message: "The bill data is invalid. Review the items and payments." };
  }
  const data = parsed.data;

  const supabase = await createClient();

  try {
    const { data: saleId, error } = await supabase.rpc("create_sale", {
      p_business_id: guard.context.business.id,
      p_client_id: data.clientId,
      p_items: data.items.map((item) => ({
        product_id: item.productId,
        quantity: item.quantity,
        discount_paise: item.discountPaise,
      })),
      p_payments: data.payments.map((payment) => ({
        method: payment.method,
        amount_paise: payment.amountPaise,
        reference: payment.reference ?? null,
      })),
      p_customer_id: data.customerId,
      p_bill_discount_paise: data.billDiscountPaise,
      p_tax_percent: null,
      p_tax_inclusive: null,
      p_notes: data.notes ?? null,
      p_expected_total_paise: data.expectedTotalPaise ?? null,
    });

    if (error) {
      // No SQLSTATE means the request never reached the database (network).
      const offline = !error.code;
      return {
        ok: false,
        message: offline
          ? "Connection lost. The bill is kept on this device and will sync when you are back online."
          : friendlyDbError(error),
        offline: offline || undefined,
      };
    }

    return { ok: true, saleId: String(saleId) };
  } catch {
    return {
      ok: false,
      offline: true,
      message: "Connection lost. The bill is kept on this device and will sync when you are back online.",
    };
  }
}
