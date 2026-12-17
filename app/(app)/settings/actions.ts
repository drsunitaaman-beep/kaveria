"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { actionContext, BUSINESS_COOKIE } from "@/lib/auth";
import { fieldErrors, friendlyDbError } from "@/lib/validation/errors";
import { optionalText } from "@/lib/validation/common";
import { isEmailConfigured, sendEmail, escapeHtml } from "@/lib/email";
import type { ActionResult } from "@/lib/actions/types";
import { cookies } from "next/headers";

const profileSchema = z.object({
  fullName: z.string().trim().min(1, "Name is required").max(120),
  phone: optionalText(20),
});

export async function updateProfileAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { ok: false, message: "Your session has expired. Sign in again." };

  const parsed = profileSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, message: "Please fix the fields.", fieldErrors: fieldErrors(parsed.error) };
  }

  const { error } = await supabase
    .from("profiles")
    .update({ full_name: parsed.data.fullName, phone: parsed.data.phone })
    .eq("id", userData.user.id);

  if (error) return { ok: false, message: friendlyDbError(error) };

  revalidatePath("/settings");
  return { ok: true, message: "Profile updated." };
}

const businessSchema = z.object({
  name: z.string().trim().min(2, "At least 2 characters").max(160),
  phone: optionalText(20),
  email: z
    .string()
    .trim()
    .max(254)
    .optional()
    .transform((value) => (value ? value : null))
    .refine((value) => value === null || value.includes("@"), "Enter a valid email"),
  address: optionalText(500),
  gstin: optionalText(20),
  invoicePrefix: z.string().trim().min(1, "Required").max(12),
  taxPercent: z
    .string()
    .trim()
    .regex(/^\d{1,3}(\.\d{1,2})?$/, "Enter a percentage like 18 or 5.5")
    .transform(Number)
    .refine((value) => value >= 0 && value <= 100, "Must be between 0 and 100"),
  lowStockDefault: z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,3})?$/, "Enter a valid number")
    .transform(Number),
});

export async function updateBusinessAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const guard = await actionContext("business:manage_settings");
  if (!guard.ok) return { ok: false, message: guard.message };

  const parsed = businessSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, message: "Please fix the fields.", fieldErrors: fieldErrors(parsed.error) };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("businesses")
    .update({
      name: parsed.data.name,
      phone: parsed.data.phone,
      email: parsed.data.email,
      address: parsed.data.address,
      gstin: parsed.data.gstin,
      invoice_prefix: parsed.data.invoicePrefix,
      tax_percent: parsed.data.taxPercent,
      tax_inclusive: formData.get("taxInclusive") === "on",
      low_stock_default: parsed.data.lowStockDefault,
    })
    .eq("id", guard.context.business.id);

  if (error) return { ok: false, message: friendlyDbError(error) };

  revalidatePath("/settings/business");
  revalidatePath("/", "layout");
  return { ok: true, message: "Business settings saved." };
}

/**
 * Account deletion is a REQUEST, not immediate deletion. A human verifies
 * ownership and follows the documented retention workflow (see
 * BACKUP_AND_RECOVERY.md) - irreversible actions never happen from a single
 * click.
 */
export async function requestAccountDeletionAction(
  _prev: ActionResult,
  _formData: FormData,
): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user?.email) {
    return { ok: false, message: "Your session has expired. Sign in again." };
  }

  if (!isEmailConfigured() || !process.env.CONTACT_INBOX) {
    return {
      ok: false,
      message:
        "Email delivery is not configured on this deployment. Please use the contact page to request deletion - we will verify your identity before anything is deleted.",
    };
  }

  const result = await sendEmail({
    to: process.env.CONTACT_INBOX,
    subject: "[Deletion request] Business data deletion",
    text: `Account deletion requested by ${userData.user.email} (user ${userData.user.id}). Verify identity, confirm with the user, then follow BACKUP_AND_RECOVERY.md.`,
    html: `<h2>Account deletion request</h2><p>From: ${escapeHtml(userData.user.email)}</p><p>Verify identity, confirm with the user, then follow the documented retention workflow.</p>`,
  });

  if (!result.ok) {
    return { ok: false, message: "We could not send the request right now. Please try again later." };
  }

  return {
    ok: true,
    message:
      "Your request was sent. We will verify your identity by email and confirm before anything is deleted. Nothing is deleted immediately.",
  };
}

export async function signOutEverywhereAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "global" });
  const cookieStore = await cookies();
  cookieStore.delete(BUSINESS_COOKIE);
  redirect("/login");
}
