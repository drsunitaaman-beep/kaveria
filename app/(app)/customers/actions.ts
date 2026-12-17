"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { actionContext } from "@/lib/auth";
import { fieldErrors, friendlyDbError } from "@/lib/validation/errors";
import { optionalText, rupeeField } from "@/lib/validation/common";
import type { ActionResult } from "@/lib/actions/types";

const customerSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(160),
  phone: optionalText(20),
  email: z
    .string()
    .trim()
    .max(254)
    .optional()
    .transform((value) => (value ? value : null))
    .refine((value) => value === null || value.includes("@"), "Enter a valid email"),
  address: optionalText(500),
  notes: optionalText(1000),
});

export async function createCustomerAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const guard = await actionContext("customers:manage");
  if (!guard.ok) return { ok: false, message: guard.message };

  const parsed = customerSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, message: "Please fix the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("customers")
    .insert({ business_id: guard.context.business.id, ...parsed.data })
    .select("id")
    .single();

  if (error || !data) return { ok: false, message: friendlyDbError(error) };

  revalidatePath("/customers");
  revalidatePath("/dashboard");
  redirect(`/customers/${data.id}`);
}

export async function updateCustomerAction(
  customerId: string,
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const guard = await actionContext("customers:manage");
  if (!guard.ok) return { ok: false, message: guard.message };

  const parsed = customerSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, message: "Please fix the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("customers")
    .update(parsed.data)
    .eq("id", customerId)
    .eq("business_id", guard.context.business.id);

  if (error) return { ok: false, message: friendlyDbError(error) };

  revalidatePath(`/customers/${customerId}`);
  revalidatePath("/customers");
  return { ok: true, message: "Customer updated." };
}

export async function recordCustomerPaymentAction(
  customerId: string,
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const guard = await actionContext("payments:record");
  if (!guard.ok) return { ok: false, message: guard.message };

  const schema = z.object({
    amount: rupeeField,
    method: z.enum(["cash", "upi", "card", "bank_transfer", "other"]),
    reference: optionalText(120),
  });
  const parsed = schema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, message: "Please fix the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  }
  if (parsed.data.amount <= 0) {
    return { ok: false, message: "Enter an amount greater than zero." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("record_customer_payment", {
    p_customer_id: customerId,
    p_amount_paise: parsed.data.amount,
    p_method: parsed.data.method,
    p_reference: parsed.data.reference,
    p_notes: null,
  });

  if (error) return { ok: false, message: friendlyDbError(error) };

  revalidatePath(`/customers/${customerId}`);
  revalidatePath("/customers");
  revalidatePath("/payments");
  revalidatePath("/dashboard");
  return { ok: true, message: "Payment recorded against the customer's balance." };
}

export async function toggleCustomerArchiveAction(
  customerId: string,
  archive: boolean,
): Promise<ActionResult> {
  const guard = await actionContext("customers:manage");
  if (!guard.ok) return { ok: false, message: guard.message };

  const supabase = await createClient();
  const { error } = await supabase
    .from("customers")
    .update({ is_archived: archive })
    .eq("id", customerId)
    .eq("business_id", guard.context.business.id);

  if (error) return { ok: false, message: friendlyDbError(error) };

  revalidatePath("/customers");
  revalidatePath(`/customers/${customerId}`);
  return { ok: true, message: archive ? "Customer archived." : "Customer restored." };
}
