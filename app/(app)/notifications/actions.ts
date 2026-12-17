"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { actionContext } from "@/lib/auth";

export async function markAllNotificationsReadAction(): Promise<void> {
  const guard = await actionContext("business:view");
  if (!guard.ok) return;

  const supabase = await createClient();
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("business_id", guard.context.business.id)
    .eq("user_id", guard.context.user.id)
    .is("read_at", null);

  if (error) {
    console.error("[notifications] mark read failed:", error.code);
    return;
  }

  revalidatePath("/notifications");
}
