"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { actionContext } from "@/lib/auth";
import { fieldErrors, friendlyDbError } from "@/lib/validation/errors";
import { optionalText } from "@/lib/validation/common";
import type { ActionResult } from "@/lib/actions/types";

const ORDER_STATUSES = ["pending", "preparing", "ready", "completed", "cancelled"] as const;

const createOrderSchema = z.object({
  customerId: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value ? value : null)),
  customerName: optionalText(160),
  customerPhone: optionalText(20),
  type: z.enum(["pickup", "delivery"]),
  notes: optionalText(1000),
  deliveryAddress: optionalText(500),
});

export async function createOrderAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const guard = await actionContext("orders:manage");
  if (!guard.ok) return { ok: false, message: guard.message };

  const parsed = createOrderSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, message: "Please fix the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  }
  if (parsed.data.customerId === null && !parsed.data.customerName) {
    return { ok: false, message: "Choose a customer or enter a name.", fieldErrors: { customerName: "Required for walk-in orders" } };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("orders")
    .insert({
      business_id: guard.context.business.id,
      customer_id: parsed.data.customerId,
      customer_name: parsed.data.customerName,
      customer_phone: parsed.data.customerPhone,
      type: parsed.data.type,
      notes: parsed.data.notes,
      delivery_address: parsed.data.deliveryAddress,
      created_by: guard.context.user.id,
    })
    .select("id")
    .single();

  if (error || !data) return { ok: false, message: friendlyDbError(error) };

  revalidatePath("/orders");
  redirect(`/orders/${data.id}`);
}

async function recalculateOrderTotal(
  supabase: Awaited<ReturnType<typeof createClient>>,
  orderId: string,
): Promise<void> {
  const { data: items } = await supabase
    .from("order_items")
    .select("line_total_paise")
    .eq("order_id", orderId);
  const total = ((items ?? []) as { line_total_paise: number }[]).reduce(
    (sum, item) => sum + Number(item.line_total_paise),
    0,
  );
  await supabase.from("orders").update({ total_paise: total }).eq("id", orderId);
}

export async function addOrderItemAction(
  orderId: string,
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const guard = await actionContext("orders:manage");
  if (!guard.ok) return { ok: false, message: guard.message };

  const schema = z.object({
    productId: z.string().uuid("Choose a product"),
    quantity: z
      .string()
      .trim()
      .regex(/^\d+(\.\d{1,3})?$/, "Enter a valid quantity")
      .transform(Number)
      .refine((value) => value > 0, "Quantity must be positive"),
  });
  const parsed = schema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, message: "Check the item details.", fieldErrors: fieldErrors(parsed.error) };
  }

  const supabase = await createClient();
  const { data: order } = await supabase
    .from("orders")
    .select("id, business_id, status")
    .eq("id", orderId)
    .maybeSingle();
  if (!order) return { ok: false, message: "Order not found." };
  if (order.status === "completed" || order.status === "cancelled") {
    return { ok: false, message: "This order is closed - reopen it first or create a new one." };
  }

  const { data: product } = await supabase
    .from("products")
    .select("id, name, selling_price_paise, status, business_id")
    .eq("id", parsed.data.productId)
    .eq("business_id", guard.context.business.id)
    .maybeSingle();
  if (!product || product.status !== "active") {
    return { ok: false, message: "That product is not available." };
  }

  const lineTotal = Math.round(Number(product.selling_price_paise) * parsed.data.quantity);
  const { error } = await supabase.from("order_items").insert({
    order_id: orderId,
    business_id: guard.context.business.id,
    product_id: product.id,
    name: product.name,
    quantity: parsed.data.quantity,
    unit_price_paise: Number(product.selling_price_paise),
    line_total_paise: lineTotal,
  });
  if (error) return { ok: false, message: friendlyDbError(error) };

  await recalculateOrderTotal(supabase, orderId);
  revalidatePath(`/orders/${orderId}`);
  return { ok: true, message: "Item added to the order." };
}

export async function removeOrderItemAction(
  orderId: string,
  itemId: string,
): Promise<ActionResult> {
  const guard = await actionContext("orders:manage");
  if (!guard.ok) return { ok: false, message: guard.message };

  const supabase = await createClient();
  const { error } = await supabase
    .from("order_items")
    .delete()
    .eq("id", itemId)
    .eq("order_id", orderId)
    .eq("business_id", guard.context.business.id);
  if (error) return { ok: false, message: friendlyDbError(error) };

  await recalculateOrderTotal(supabase, orderId);
  revalidatePath(`/orders/${orderId}`);
  return { ok: true, message: "Item removed." };
}

export async function updateOrderStatusAction(
  orderId: string,
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const guard = await actionContext("orders:manage");
  if (!guard.ok) return { ok: false, message: guard.message };

  const parsed = z.enum(ORDER_STATUSES).safeParse(formData.get("status"));
  if (!parsed.success) return { ok: false, message: "Choose a valid status." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("orders")
    .update({ status: parsed.data })
    .eq("id", orderId)
    .eq("business_id", guard.context.business.id);
  if (error) return { ok: false, message: friendlyDbError(error) };

  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/orders");
  return { ok: true, message: `Order marked as ${parsed.data}.` };
}
