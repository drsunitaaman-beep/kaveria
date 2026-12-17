"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { actionContext } from "@/lib/auth";
import { fieldErrors, friendlyDbError } from "@/lib/validation/errors";
import { optionalText, rupeeField } from "@/lib/validation/common";
import type { ActionResult } from "@/lib/actions/types";

const supplierSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(160),
  contactName: optionalText(120),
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

export async function createSupplierAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const guard = await actionContext("suppliers:manage");
  if (!guard.ok) return { ok: false, message: guard.message };

  const parsed = supplierSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, message: "Please fix the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("suppliers")
    .insert({
      business_id: guard.context.business.id,
      name: parsed.data.name,
      contact_name: parsed.data.contactName,
      phone: parsed.data.phone,
      email: parsed.data.email,
      address: parsed.data.address,
      notes: parsed.data.notes,
    })
    .select("id")
    .single();

  if (error || !data) return { ok: false, message: friendlyDbError(error) };

  revalidatePath("/suppliers");
  redirect(`/suppliers/${data.id}`);
}

export async function recordSupplierPaymentAction(
  supplierId: string,
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const guard = await actionContext("suppliers:manage");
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

  const supabase = await createClient();
  const { error } = await supabase.rpc("record_supplier_payment", {
    p_supplier_id: supplierId,
    p_amount_paise: parsed.data.amount,
    p_method: parsed.data.method,
    p_reference: parsed.data.reference,
    p_notes: null,
  });

  if (error) return { ok: false, message: friendlyDbError(error) };

  revalidatePath(`/suppliers/${supplierId}`);
  revalidatePath("/suppliers");
  revalidatePath("/payments");
  return { ok: true, message: "Supplier payment recorded." };
}

export async function createPurchaseAction(
  supplierId: string,
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const guard = await actionContext("suppliers:manage");
  if (!guard.ok) return { ok: false, message: guard.message };

  const purchaseSchema = z.object({
    notes: optionalText(1000),
    productIds: z.array(z.string().uuid()),
    quantities: z.array(z.string()),
    unitCosts: z.array(z.string()),
  });

  const parsed = purchaseSchema.safeParse({
    notes: formData.get("notes"),
    productIds: formData.getAll("productId"),
    quantities: formData.getAll("quantity"),
    unitCosts: formData.getAll("unitCost"),
  });
  if (!parsed.success) {
    return { ok: false, message: "Check the purchase lines." };
  }

  const lines: { productId: string; quantity: number; unitCostPaise: number }[] = [];
  for (let index = 0; index < parsed.data.productIds.length; index += 1) {
    const productId = parsed.data.productIds[index] ?? "";
    const quantityRaw = parsed.data.quantities[index] ?? "";
    const costRaw = parsed.data.unitCosts[index] ?? "";
    if (!productId && !quantityRaw && !costRaw) continue; // empty row
    if (!productId) return { ok: false, message: "Every purchase line needs a product." };
    if (!/^\d+(\.\d{1,3})?$/.test(quantityRaw) || Number(quantityRaw) <= 0) {
      return { ok: false, message: "Enter a valid quantity on every line." };
    }
    const cost = rupeeField.safeParse(costRaw);
    if (!cost.success) return { ok: false, message: "Enter a valid unit cost on every line." };
    lines.push({ productId, quantity: Number(quantityRaw), unitCostPaise: cost.data });
  }

  if (lines.length === 0) return { ok: false, message: "Add at least one purchase line." };

  const supabase = await createClient();
  const businessId = guard.context.business.id;

  // Verify every product belongs to this business before writing anything.
  const { data: products } = await supabase
    .from("products")
    .select("id")
    .eq("business_id", businessId)
    .in("id", lines.map((line) => line.productId));
  if (!products || products.length !== new Set(lines.map((line) => line.productId)).size) {
    return { ok: false, message: "One of the products is not in this business." };
  }

  const total = lines.reduce((sum, line) => sum + Math.round(line.unitCostPaise * line.quantity), 0);

  const { data: purchase, error } = await supabase
    .from("supplier_purchases")
    .insert({
      business_id: businessId,
      supplier_id: supplierId,
      purchase_number: `PUR-${Date.now().toString(36).toUpperCase()}`,
      total_paise: total,
      notes: parsed.data.notes,
      created_by: guard.context.user.id,
    })
    .select("id")
    .single();

  if (error || !purchase) return { ok: false, message: friendlyDbError(error) };

  const { error: itemsError } = await supabase.from("supplier_purchase_items").insert(
    lines.map((line) => ({
      purchase_id: purchase.id,
      business_id: businessId,
      product_id: line.productId,
      quantity: line.quantity,
      unit_cost_paise: line.unitCostPaise,
    })),
  );

  if (itemsError) {
    // Best-effort cleanup: remove the empty purchase header.
    await supabase.from("supplier_purchases").delete().eq("id", purchase.id);
    return { ok: false, message: friendlyDbError(itemsError) };
  }

  revalidatePath(`/suppliers/${supplierId}`);
  return { ok: true, message: "Purchase saved as draft. Receive it to add stock." };
}

export async function receivePurchaseAction(purchaseId: string, supplierId: string): Promise<ActionResult> {
  const guard = await actionContext("suppliers:manage");
  if (!guard.ok) return { ok: false, message: guard.message };

  const supabase = await createClient();
  const { error } = await supabase.rpc("receive_supplier_purchase", { p_purchase_id: purchaseId });
  if (error) return { ok: false, message: friendlyDbError(error) };

  revalidatePath(`/suppliers/${supplierId}`);
  revalidatePath("/inventory");
  revalidatePath("/dashboard");
  return { ok: true, message: "Purchase received - stock updated." };
}
