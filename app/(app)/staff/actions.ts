"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { actionContext, BUSINESS_COOKIE } from "@/lib/auth";
import { fieldErrors, friendlyDbError } from "@/lib/validation/errors";
import { isEmailConfigured, sendEmail, escapeHtml } from "@/lib/email";
import { publicEnv } from "@/lib/env";
import type { ActionResult } from "@/lib/actions/types";

const inviteSchema = z.object({
  email: z.string().trim().email("Enter a valid email").max(254),
  role: z.enum(["manager", "cashier", "staff"]),
});

export async function inviteStaffAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const guard = await actionContext("business:manage_staff");
  if (!guard.ok) return { ok: false, message: guard.message };

  const parsed = inviteSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, message: "Check the invitation details.", fieldErrors: fieldErrors(parsed.error) };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("business_invitations")
    .insert({
      business_id: guard.context.business.id,
      email: parsed.data.email.toLowerCase(),
      role: parsed.data.role,
      invited_by: guard.context.user.id,
    })
    .select("token")
    .single();

  if (error || !data) {
    if (error?.code === "23505") {
      return { ok: false, message: "There is already a pending invitation for this email." };
    }
    return { ok: false, message: friendlyDbError(error) };
  }

  const link = `${publicEnv.appUrl}/accept-invite?token=${data.token}`;

  if (isEmailConfigured()) {
    const result = await sendEmail({
      to: parsed.data.email,
      subject: `You are invited to ${guard.context.business.name} on KAVERIA`,
      text: `You have been invited to join ${guard.context.business.name} as ${parsed.data.role}.\n\nAccept: ${link}\n\nThe invitation expires in 7 days.`,
      html: `
        <h2>Join ${escapeHtml(guard.context.business.name)} on KAVERIA</h2>
        <p>You have been invited as <strong>${parsed.data.role}</strong>.</p>
        <p><a href="${link}">Accept the invitation</a></p>
        <p>The invitation expires in 7 days. If you were not expecting it, ignore this email.</p>
      `,
    });
    if (result.ok) {
      revalidatePath("/staff");
      return { ok: true, message: `Invitation email sent to ${parsed.data.email}.` };
    }
  }

  revalidatePath("/staff");
  return {
    ok: true,
    message: `Email delivery is not configured, so share this secure invitation link manually (valid 7 days): ${link}`,
  };
}

export async function updateMemberRoleAction(
  memberId: string,
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const guard = await actionContext("business:manage_staff");
  if (!guard.ok) return { ok: false, message: guard.message };
  if (guard.context.membership.role !== "owner") {
    return { ok: false, message: "Only the owner can change roles." };
  }

  const parsed = z.enum(["owner", "manager", "cashier", "staff"]).safeParse(formData.get("role"));
  if (!parsed.success) return { ok: false, message: "Choose a valid role." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("business_members")
    .update({ role: parsed.data })
    .eq("id", memberId)
    .eq("business_id", guard.context.business.id);

  if (error) return { ok: false, message: friendlyDbError(error) };

  revalidatePath("/staff");
  return { ok: true, message: "Role updated." };
}

export async function removeMemberAction(memberId: string): Promise<ActionResult> {
  const guard = await actionContext("business:manage_staff");
  if (!guard.ok) return { ok: false, message: guard.message };

  const supabase = await createClient();
  const { error } = await supabase
    .from("business_members")
    .delete()
    .eq("id", memberId)
    .eq("business_id", guard.context.business.id);

  if (error) return { ok: false, message: friendlyDbError(error) };

  revalidatePath("/staff");
  return { ok: true, message: "Member removed." };
}

export async function acceptInvitationAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const token = z.string().min(20).max(100).safeParse(formData.get("token"));
  if (!token.success) return { ok: false, message: "This invitation link is invalid." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("accept_invitation", { p_token: token.data });
  if (error || !data) return { ok: false, message: friendlyDbError(error) };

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
