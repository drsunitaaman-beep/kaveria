"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { actionContext } from "@/lib/auth";
import { fieldErrors, friendlyDbError } from "@/lib/validation/errors";
import { optionalText, rupeeField } from "@/lib/validation/common";
import type { ActionResult } from "@/lib/actions/types";

const expenseSchema = z.object({
  categoryName: z.string().trim().min(1, "Category is required").max(80),
  amount: rupeeField,
  method: z.enum(["cash", "upi", "card", "bank_transfer", "other"]),
  isPaid: z.string().optional(),
  reference: optionalText(120),
  notes: optionalText(1000),
});

export async function createExpenseAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const guard = await actionContext("expenses:manage");
  if (!guard.ok) return { ok: false, message: guard.message };

  const parsed = expenseSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, message: "Please fix the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  }
  if (parsed.data.amount <= 0) {
    return { ok: false, message: "Amount must be greater than zero." };
  }

  const supabase = await createClient();
  const businessId = guard.context.business.id;

  let categoryId: string | null = null;
  const { data: existingCategory } = await supabase
    .from("expense_categories")
    .select("id")
    .eq("business_id", businessId)
    .ilike("name", parsed.data.categoryName)
    .maybeSingle();

  if (existingCategory) {
    categoryId = existingCategory.id;
  } else {
    const { data: created } = await supabase
      .from("expense_categories")
      .insert({ business_id: businessId, name: parsed.data.categoryName })
      .select("id")
      .single();
    categoryId = created?.id ?? null;
  }

  const isPaid = parsed.data.isPaid === "on";
  const { error } = await supabase.from("expenses").insert({
    business_id: businessId,
    category_id: categoryId,
    category_name: parsed.data.categoryName,
    amount_paise: parsed.data.amount,
    method: parsed.data.method,
    is_paid: isPaid,
    paid_at: isPaid ? new Date().toISOString() : null,
    reference: parsed.data.reference,
    notes: parsed.data.notes,
    created_by: guard.context.user.id,
  });

  if (error) return { ok: false, message: friendlyDbError(error) };

  revalidatePath("/expenses");
  return { ok: true, message: "Expense recorded." };
}

export async function deleteExpenseAction(expenseId: string): Promise<ActionResult> {
  const guard = await actionContext("expenses:manage");
  if (!guard.ok) return { ok: false, message: guard.message };

  const supabase = await createClient();
  const { error } = await supabase
    .from("expenses")
    .delete()
    .eq("id", expenseId)
    .eq("business_id", guard.context.business.id);
  if (error) return { ok: false, message: friendlyDbError(error) };

  revalidatePath("/expenses");
  return { ok: true, message: "Expense deleted." };
}
