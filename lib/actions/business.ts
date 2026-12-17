"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { BUSINESS_COOKIE, getMemberships, requireUser } from "@/lib/auth";

export interface CreateBusinessState {
  status: "idle" | "error";
  message: string;
  fieldErrors?: { name?: string };
}

const businessNameSchema = z
  .string()
  .trim()
  .min(2, "Business name must be at least 2 characters")
  .max(160, "Business name is too long");

export async function createBusinessAction(
  _prev: CreateBusinessState,
  formData: FormData,
): Promise<CreateBusinessState> {
  await requireUser();

  const parsed = businessNameSchema.safeParse(formData.get("name"));
  if (!parsed.success) {
    return {
      status: "error",
      message: "Please enter a valid business name.",
      fieldErrors: { name: parsed.error.issues[0]?.message },
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_business_with_owner", {
    p_name: parsed.data,
  });

  if (error || !data) {
    console.error("[business] creation failed:", error?.code);
    return {
      status: "error",
      message:
        error?.code === "28000"
          ? "Your session expired. Please sign in again."
          : "We could not create the business. Please try again.",
    };
  }

  const cookieStore = await cookies();
  cookieStore.set(BUSINESS_COOKIE, String(data), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });

  revalidatePath("/", "layout");
  redirect("/dashboard");
}

/**
 * Switches the active business. The selected id is checked against the
 * user's real memberships - a forged value is ignored.
 */
export async function switchBusinessAction(businessId: string): Promise<void> {
  await requireUser();
  const memberships = await getMemberships();
  if (!memberships.some((membership) => membership.businessId === businessId)) {
    return;
  }

  const cookieStore = await cookies();
  cookieStore.set(BUSINESS_COOKIE, businessId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });

  revalidatePath("/", "layout");
  redirect("/dashboard");
}
