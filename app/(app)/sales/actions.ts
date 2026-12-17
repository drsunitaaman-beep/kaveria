"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { actionContext } from "@/lib/auth";
import { friendlyDbError } from "@/lib/validation/errors";
import { parseRupeesToPaise } from "@/lib/money";
import type { ActionResult } from "@/lib/actions/types";

function revalidateSale(saleId: string): void {
  revalidatePath(`/sales/${saleId}`);
  revalidatePath("/sales");
  revalidatePath("/inventory");
  revalidatePath("/dashboard");
  revalidatePath("/customers");
}

export async function cancelSaleAction(
  saleId: string,
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const guard = await actionContext("sales:cancel");
  if (!guard.ok) return { ok: false, message: guard.message };

  const reason = z.string().trim().min(3, "Give a short reason").max(500).safeParse(formData.get("reason"));
  if (!reason.success) {
    return { ok: false, message: "Please add a reason.", fieldErrors: { reason: "At least 3 characters" } };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("cancel_sale", {
    p_sale_id: saleId,
    p_reason: reason.data,
  });

  if (error) return { ok: false, message: friendlyDbError(error) };

  revalidateSale(saleId);
  return { ok: true, message: "Sale cancelled. Stock has been restored." };
}

export async function refundSaleAction(
  saleId: string,
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const guard = await actionContext("sales:refund");
  if (!guard.ok) return { ok: false, message: guard.message };

  const amountRaw = String(formData.get("amount") ?? "");
  const amountPaise = parseRupeesToPaise(amountRaw);
  if (amountPaise === null || amountPaise <= 0) {
    return { ok: false, message: "Enter a valid refund amount.", fieldErrors: { amount: "Invalid amount" } };
  }

  const reason = z.string().trim().min(3, "Give a short reason").max(500).safeParse(formData.get("reason"));
  if (!reason.success) {
    return { ok: false, message: "Please add a reason.", fieldErrors: { reason: "At least 3 characters" } };
  }

  const restock = formData.get("restock") === "on";

  const supabase = await createClient();
  const { error } = await supabase.rpc("refund_sale", {
    p_sale_id: saleId,
    p_amount_paise: amountPaise,
    p_reason: reason.data,
    p_restock: restock,
  });

  if (error) return { ok: false, message: friendlyDbError(error) };

  revalidateSale(saleId);
  return {
    ok: true,
    message: restock
      ? "Refund recorded and stock restored."
      : "Refund recorded. Give the money back to the customer by your usual method.",
  };
}
