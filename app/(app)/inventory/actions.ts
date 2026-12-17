"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { actionContext } from "@/lib/auth";
import { productSchema, stockAdjustSchema } from "@/lib/validation/product";
import { fieldErrors, friendlyDbError } from "@/lib/validation/errors";
import type { ActionResult } from "@/lib/actions/types";

function formValues(formData: FormData): Record<string, unknown> {
  return Object.fromEntries(formData.entries());
}

/** Finds or creates the category typed by the user, scoped to the business. */
async function resolveCategoryId(
  supabase: Awaited<ReturnType<typeof createClient>>,
  businessId: string,
  categoryName: string | null,
): Promise<string | null> {
  if (!categoryName) return null;

  const { data: existing } = await supabase
    .from("product_categories")
    .select("id")
    .eq("business_id", businessId)
    .ilike("name", categoryName)
    .maybeSingle();

  if (existing) return existing.id as string;

  const { data: created, error } = await supabase
    .from("product_categories")
    .insert({ business_id: businessId, name: categoryName })
    .select("id")
    .single();

  if (error || !created) return null;
  return created.id as string;
}

export async function createProductAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const guard = await actionContext("inventory:create");
  if (!guard.ok) return { ok: false, message: guard.message };

  const parsed = productSchema.safeParse(formValues(formData));
  if (!parsed.success) {
    return {
      ok: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: fieldErrors(parsed.error),
    };
  }

  const supabase = await createClient();
  const businessId = guard.context.business.id;
  const categoryId = await resolveCategoryId(supabase, businessId, parsed.data.categoryName);

  const { data, error } = await supabase
    .from("products")
    .insert({
      business_id: businessId,
      name: parsed.data.name,
      sku: parsed.data.sku,
      barcode: parsed.data.barcode,
      category_id: categoryId,
      supplier_id: parsed.data.supplierId,
      unit: parsed.data.unit,
      purchase_price_paise: parsed.data.purchasePricePaise,
      selling_price_paise: parsed.data.sellingPricePaise,
      low_stock_threshold: parsed.data.lowStockThreshold,
      stock_quantity: parsed.data.openingStock,
      description: parsed.data.description,
    })
    .select("id")
    .single();

  if (error || !data) {
    return { ok: false, message: friendlyDbError(error) };
  }

  revalidatePath("/inventory");
  revalidatePath("/dashboard");
  redirect(`/inventory/${data.id}`);
}

export async function updateProductAction(
  productId: string,
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const guard = await actionContext("inventory:edit");
  if (!guard.ok) return { ok: false, message: guard.message };

  const parsed = productSchema.safeParse(formValues(formData));
  if (!parsed.success) {
    return {
      ok: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: fieldErrors(parsed.error),
    };
  }

  const supabase = await createClient();
  const businessId = guard.context.business.id;
  const categoryId = await resolveCategoryId(supabase, businessId, parsed.data.categoryName);

  const { error } = await supabase
    .from("products")
    .update({
      name: parsed.data.name,
      sku: parsed.data.sku,
      barcode: parsed.data.barcode,
      category_id: categoryId,
      supplier_id: parsed.data.supplierId,
      unit: parsed.data.unit,
      purchase_price_paise: parsed.data.purchasePricePaise,
      selling_price_paise: parsed.data.sellingPricePaise,
      low_stock_threshold: parsed.data.lowStockThreshold,
      description: parsed.data.description,
      // stock_quantity is deliberately NOT updated here - it changes only
      // through the audited stock functions.
    })
    .eq("id", productId)
    .eq("business_id", businessId);

  if (error) return { ok: false, message: friendlyDbError(error) };

  revalidatePath("/inventory");
  revalidatePath(`/inventory/${productId}`);
  return { ok: true, message: "Product updated." };
}

export async function archiveProductAction(
  productId: string,
  _prev: ActionResult,
  _formData: FormData,
): Promise<ActionResult> {
  const guard = await actionContext("inventory:archive");
  if (!guard.ok) return { ok: false, message: guard.message };

  const supabase = await createClient();
  const { error } = await supabase
    .from("products")
    .update({ status: "archived" })
    .eq("id", productId)
    .eq("business_id", guard.context.business.id);

  if (error) return { ok: false, message: friendlyDbError(error) };

  revalidatePath("/inventory");
  redirect("/inventory");
}

export async function adjustStockAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const guard = await actionContext("inventory:adjust");
  if (!guard.ok) return { ok: false, message: guard.message };

  const parsed = stockAdjustSchema.safeParse(formValues(formData));
  if (!parsed.success) {
    return {
      ok: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: fieldErrors(parsed.error),
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("adjust_stock", {
    p_product_id: parsed.data.productId,
    p_delta: parsed.data.delta,
    p_reason: parsed.data.reason,
    p_notes: parsed.data.notes,
    p_type: parsed.data.type,
  });

  if (error) return { ok: false, message: friendlyDbError(error) };

  revalidatePath(`/inventory/${parsed.data.productId}`);
  revalidatePath("/inventory");
  revalidatePath("/dashboard");
  return { ok: true, message: "Stock adjusted and recorded." };
}
