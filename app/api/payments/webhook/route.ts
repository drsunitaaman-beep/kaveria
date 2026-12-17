import { NextResponse, type NextRequest } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

/**
 * Payment provider webhook.
 *
 * SECURITY MODEL
 *  - The raw request body is verified with an HMAC-SHA256 signature
 *    (x-kaveria-signature, hex). Unsigned or forged requests are rejected.
 *  - Events are stored uniquely per (provider, event_id): a replayed or
 *    duplicated delivery is acknowledged but never processed twice.
 *  - A browser can never activate a subscription - only this verified
 *    server-to-server path writes billing state.
 *
 * PROVIDER ADAPTER: the payload is normalised. A real provider (Razorpay,
 * Stripe, PayU...) must be mapped to this shape by a thin adapter, and its
 * own signature scheme must be verified. Until PAYMENT_PROVIDER and
 * PAYMENT_WEBHOOK_SECRET are configured this endpoint answers 503 - it
 * never pretends payments work.
 */

const eventSchema = z.object({
  event_id: z.string().min(1).max(200),
  event_type: z.enum([
    "subscription.payment_succeeded",
    "subscription.payment_failed",
    "subscription.cancelled",
  ]),
  data: z.object({
    business_id: z.string().uuid(),
    provider_payment_id: z.string().min(1).max(200),
    amount_paise: z.number().int().positive().max(10_000_000_000),
    plan_id: z.enum(["normal", "pro", "expert"]).optional(),
    period_end: z.string().datetime().optional(),
  }),
});

export async function POST(request: NextRequest) {
  const secret = process.env.PAYMENT_WEBHOOK_SECRET;
  const provider = process.env.PAYMENT_PROVIDER;

  if (!secret || !provider) {
    return NextResponse.json(
      { error: "Payment provider is not configured on this deployment." },
      { status: 503 },
    );
  }

  const rawBody = await request.text();
  if (rawBody.length > 1_000_000) {
    return NextResponse.json({ error: "Payload too large." }, { status: 413 });
  }

  const signature = request.headers.get("x-kaveria-signature") ?? "";
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  const signatureValid =
    signature.length === expected.length &&
    timingSafeEqual(Buffer.from(signature, "utf8"), Buffer.from(expected, "utf8"));

  if (!signatureValid) {
    return NextResponse.json({ error: "Invalid signature." }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const parsed = eventSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ error: "Unsupported event shape." }, { status: 400 });
  }
  const event = parsed.data;

  let admin: ReturnType<typeof createAdminClient>;
  try {
    admin = createAdminClient();
  } catch {
    return NextResponse.json({ error: "Server is not configured." }, { status: 503 });
  }

  // Idempotency gate: the unique (provider, event_id) index decides.
  const { data: stored, error: storeError } = await admin
    .from("payment_webhook_events")
    .insert({
      provider,
      event_id: event.event_id,
      event_type: event.event_type,
      payload,
      signature_verified: true,
    })
    .select("id")
    .maybeSingle();

  if (storeError) {
    if (storeError.code === "23505") {
      // Already delivered before - acknowledge without reprocessing.
      return NextResponse.json({ received: true, duplicate: true });
    }
    return NextResponse.json({ error: "Could not store event." }, { status: 500 });
  }

  const eventRowId = stored?.id as string | undefined;

  try {
    const { data: subscription } = await admin
      .from("subscriptions")
      .select("id, status, current_period_end")
      .eq("business_id", event.data.business_id)
      .in("status", ["trialing", "active", "payment_pending", "cancelled"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!subscription) {
      throw new Error("No subscription for business");
    }

    if (event.event_type === "subscription.payment_succeeded") {
      if (!event.data.period_end) {
        throw new Error("payment_succeeded requires period_end");
      }

      // Record the payment once (unique provider payment id).
      const { error: paymentError } = await admin.from("subscription_payments").insert({
        subscription_id: subscription.id,
        business_id: event.data.business_id,
        amount_paise: event.data.amount_paise,
        provider,
        provider_payment_id: event.data.provider_payment_id,
        status: "paid",
        paid_at: new Date().toISOString(),
      });
      if (paymentError && paymentError.code !== "23505") throw paymentError;

      const { error: updateError } = await admin
        .from("subscriptions")
        .update({
          status: "active",
          ...(event.data.plan_id ? { plan_id: event.data.plan_id } : {}),
          current_period_start: new Date().toISOString(),
          current_period_end: event.data.period_end,
          cancel_at_period_end: false,
          // A new period starts: allow the renewal reminder for it.
          renewal_reminder_sent_at: null,
        })
        .eq("id", subscription.id);
      if (updateError) throw updateError;

      await admin.from("subscription_events").insert({
        subscription_id: subscription.id,
        business_id: event.data.business_id,
        event_type: "payment_succeeded",
        payload: { provider_payment_id: event.data.provider_payment_id },
      });
    } else if (event.event_type === "subscription.payment_failed") {
      await admin
        .from("subscriptions")
        .update({ status: "payment_pending" })
        .eq("id", subscription.id);
      await admin.from("subscription_events").insert({
        subscription_id: subscription.id,
        business_id: event.data.business_id,
        event_type: "payment_failed",
        payload: { provider_payment_id: event.data.provider_payment_id },
      });
    } else {
      await admin
        .from("subscriptions")
        .update({ cancel_at_period_end: true })
        .eq("id", subscription.id);
      await admin.from("subscription_events").insert({
        subscription_id: subscription.id,
        business_id: event.data.business_id,
        event_type: "cancellation_requested",
        payload: {},
      });
    }

    if (eventRowId) {
      await admin
        .from("payment_webhook_events")
        .update({ status: "processed", processed_at: new Date().toISOString() })
        .eq("id", eventRowId);
    }

    return NextResponse.json({ received: true });
  } catch {
    if (eventRowId) {
      await admin
        .from("payment_webhook_events")
        .update({ status: "failed", error: "processing_failed" })
        .eq("id", eventRowId);
    }
    // 500 tells the provider to retry; the idempotency gate makes retries safe.
    return NextResponse.json({ error: "Processing failed." }, { status: 500 });
  }
}
