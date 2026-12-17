import { NextResponse, type NextRequest } from "next/server";
import { createHash, timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { isEmailConfigured, sendEmail } from "@/lib/email";
import { renewalSoonEmail, trialEndingEmail } from "@/lib/email-templates";
import { publicEnv } from "@/lib/env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Scheduled reminders (trial ending, renewal soon).
 *
 * Call it from the host's cron (e.g. Vercel Cron) with:
 *   Authorization: Bearer $CRON_SECRET
 *
 * Sends each reminder once per subscription (tracked in the database), so
 * running it more often than needed is harmless.
 */
function authorized(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const header = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  // Hash first so timingSafeEqual gets equal-length buffers.
  const given = createHash("sha256").update(header).digest();
  const wanted = createHash("sha256").update(expected).digest();
  return timingSafeEqual(given, wanted);
}

export async function GET(request: NextRequest) {
  if (!process.env.CRON_SECRET) {
    return NextResponse.json({ error: "CRON_SECRET is not configured." }, { status: 503 });
  }
  if (!authorized(request)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!isEmailConfigured()) {
    return NextResponse.json({ error: "Email delivery is not configured." }, { status: 503 });
  }

  const admin = createAdminClient();
  const now = new Date();
  const inTwoDays = new Date(now.getTime() + 2 * 86_400_000);
  const inThreeDays = new Date(now.getTime() + 3 * 86_400_000);

  let trialReminders = 0;
  let renewalReminders = 0;

  async function ownerEmailFor(businessId: string): Promise<string | null> {
    const { data: owner } = await admin
      .from("business_members")
      .select("user_id")
      .eq("business_id", businessId)
      .eq("role", "owner")
      .eq("status", "active")
      .limit(1)
      .maybeSingle();
    if (!owner) return null;
    const { data } = await admin.auth.admin.getUserById(owner.user_id as string);
    return data.user?.email ?? null;
  }

  // ---- trial ending ----
  const { data: trials } = await admin
    .from("subscriptions")
    .select("id, business_id, trial_ends_at")
    .eq("status", "trialing")
    .gt("trial_ends_at", now.toISOString())
    .lte("trial_ends_at", inTwoDays.toISOString())
    .is("trial_reminder_sent_at", null)
    .limit(50);

  for (const trial of trials ?? []) {
    const email = await ownerEmailFor(trial.business_id as string);
    if (!email) continue;
    const { data: business } = await admin
      .from("businesses")
      .select("name")
      .eq("id", trial.business_id)
      .maybeSingle();
    const daysLeft = Math.max(
      1,
      Math.ceil((new Date(trial.trial_ends_at as string).getTime() - now.getTime()) / 86_400_000),
    );
    const rendered = trialEndingEmail({
      businessName: (business?.name as string) ?? "your business",
      daysLeft,
      appUrl: publicEnv.appUrl,
    });
    const sent = await sendEmail({ to: email, ...rendered });
    if (sent.ok) {
      await admin
        .from("subscriptions")
        .update({ trial_reminder_sent_at: now.toISOString() })
        .eq("id", trial.id);
      trialReminders += 1;
    }
  }

  // ---- renewal soon ----
  const { data: renewals } = await admin
    .from("subscriptions")
    .select("id, business_id, current_period_end")
    .eq("status", "active")
    .gt("current_period_end", now.toISOString())
    .lte("current_period_end", inThreeDays.toISOString())
    .is("renewal_reminder_sent_at", null)
    .limit(50);

  for (const renewal of renewals ?? []) {
    const email = await ownerEmailFor(renewal.business_id as string);
    if (!email) continue;
    const { data: business } = await admin
      .from("businesses")
      .select("name")
      .eq("id", renewal.business_id)
      .maybeSingle();
    const rendered = renewalSoonEmail({
      businessName: (business?.name as string) ?? "your business",
      date: new Date(renewal.current_period_end as string),
      appUrl: publicEnv.appUrl,
    });
    const sent = await sendEmail({ to: email, ...rendered });
    if (sent.ok) {
      await admin
        .from("subscriptions")
        .update({ renewal_reminder_sent_at: now.toISOString() })
        .eq("id", renewal.id);
      renewalReminders += 1;
    }
  }

  return NextResponse.json({ ok: true, trialReminders, renewalReminders });
}
