import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, Download, ShieldCheck } from "lucide-react";
import { requireBusiness } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatINR } from "@/lib/money";
import { getPlans } from "@/lib/plans";
import { formatDate } from "@/lib/utils";
import { PageHeader } from "@/components/app/page-header";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Subscription" };

const STATUS_TONE: Record<string, BadgeTone> = {
  trial: "brand",
  active: "success",
  expired: "danger",
  payment_pending: "warning",
  cancelled: "warning",
};

export default async function SubscriptionPage() {
  const context = await requireBusiness({ permission: "business:view" });
  const supabase = await createClient();
  const isOwner = context.membership.role === "owner";
  const plans = getPlans();
  const paymentConfigured = Boolean(process.env.PAYMENT_PROVIDER);

  let events: { id: string; event_type: string; created_at: string }[] = [];
  if (isOwner) {
    const { data } = await supabase
      .from("subscription_events")
      .select("id, event_type, created_at")
      .eq("business_id", context.business.id)
      .order("created_at", { ascending: false })
      .limit(20);
    events = (data ?? []) as { id: string; event_type: string; created_at: string }[];
  }

  const entitlement = context.entitlement;
  const currentPlan = context.subscription?.plan_id ?? "normal";

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Subscription"
        description="Your plan, trial and billing history - your data stays safe whatever the status."
      />

      <div className="mb-5 rounded-[var(--radius-card)] border border-ink-600 bg-ink-850/70 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-widest text-mist-500">Current status</p>
            <p className="mt-1 font-display text-xl font-semibold">
              {currentPlan.toUpperCase()} plan ·{" "}
              <Badge tone={STATUS_TONE[entitlement.status] ?? "neutral"}>{entitlement.status.replaceAll("_", " ")}</Badge>
            </p>
            <p className="mt-1 text-sm text-mist-400">{entitlement.reason}</p>
          </div>
          <div className="text-sm text-mist-400">
            {context.subscription?.current_period_end ? (
              <p>Renews until {formatDate(context.subscription.current_period_end, { dateStyle: "medium" })}</p>
            ) : context.subscription?.trial_ends_at ? (
              <p>Trial ends {formatDate(context.subscription.trial_ends_at, { dateStyle: "medium" })}</p>
            ) : null}
            {context.subscription?.cancel_at_period_end ? (
              <Badge tone="warning" className="mt-1">Cancels at period end</Badge>
            ) : null}
          </div>
        </div>
      </div>

      {!paymentConfigured ? (
        <Alert tone="warning" className="mb-5" title="Online payments are not enabled yet">
          The payment provider is not configured on this deployment, so no real payment can be
          collected here. To activate or change a plan, contact the KAVERIA team. Once the provider
          is configured and tested, plan changes will be available on this page.
        </Alert>
      ) : (
        <Alert tone="info" className="mb-5" title="Payment provider configured">
          Plan change buttons activate after the billing flow is enabled for your account. Contact
          support if you need to change plans right now.
        </Alert>
      )}

      <section aria-label="Plans" className="grid gap-4 lg:grid-cols-3">
        {plans.map((plan) => (
          <div
            key={plan.id}
            className={`flex flex-col rounded-2xl border p-5 ${
              plan.id === currentPlan
                ? "border-electric-500/50 bg-electric-500/[0.06]"
                : "border-ink-600 bg-ink-850/70"
            }`}
          >
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-display text-base font-semibold tracking-wide">{plan.name}</h2>
              {plan.id === currentPlan ? <Badge tone="brand">Current</Badge> : null}
            </div>
            <p className="text-sm text-mist-400">{plan.tagline}</p>
            <p className="mt-3 font-display text-2xl font-semibold">
              {plan.price.monthlyPaise ? (
                <>
                  {formatINR(plan.price.monthlyPaise, { compact: true })}
                  <span className="text-sm font-normal text-mist-400"> / month</span>
                </>
              ) : (
                "Contact us"
              )}
            </p>
            {plan.price.sixMonthPaise ? (
              <p className="text-xs text-mist-500">or {formatINR(plan.price.sixMonthPaise)} for 6 months</p>
            ) : null}
            <ul className="mt-4 flex-1 space-y-2">
              {plan.highlights.map((item) => (
                <li key={item} className="flex items-start gap-2 text-sm text-mist-300">
                  <Check className="mt-0.5 size-3.5 shrink-0 text-success-400" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
            <Link
              href={plan.id === currentPlan ? "/settings/business" : "/contact"}
              className={buttonStyles({ variant: plan.id === currentPlan ? "secondary" : "primary", className: "mt-4 w-full" })}
            >
              {plan.id === currentPlan ? "Manage business settings" : "Talk to us"}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        ))}
      </section>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-mist-500" aria-hidden="true" />
              Data safety
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-mist-400">
            <p>
              If your trial or subscription ends, paid features lock but <strong className="text-mist-200">your
              data is never deleted automatically</strong>. Renew and everything is restored exactly as it was.
            </p>
            <p>
              You can export your customer data and reports at any time while signed in:
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <Link href="/customers/export" className={buttonStyles({ variant: "secondary", size: "sm" })}>
                <Download className="size-3.5" aria-hidden="true" />
                Customer CSV
              </Link>
              <Link href="/reports/export?days=30&type=daily" className={buttonStyles({ variant: "secondary", size: "sm" })}>
                <Download className="size-3.5" aria-hidden="true" />
                Sales CSV
              </Link>
            </div>
            <p className="text-xs text-mist-500">
              Cancellation, retention and deletion details are in the Refund Policy and Privacy Policy.
            </p>
          </CardContent>
        </Card>

        {isOwner ? (
          <Card>
            <CardHeader>
              <CardTitle>Subscription history</CardTitle>
            </CardHeader>
            <CardContent>
              {events.length === 0 ? (
                <p className="text-sm text-mist-400">No events yet.</p>
              ) : (
                <ul className="space-y-2">
                  {events.map((event) => (
                    <li key={event.id} className="flex items-center justify-between gap-3 text-sm">
                      <span className="text-mist-300">{event.event_type.replaceAll("_", " ")}</span>
                      <span className="text-xs text-mist-500">
                        {formatDate(event.created_at, { dateStyle: "medium", timeStyle: "short" })}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Billing history</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-mist-400">
                Only the business owner can see billing history. Ask the owner if you need a payment receipt.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
