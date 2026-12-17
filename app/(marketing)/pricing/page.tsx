import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { MarketingHeader } from "@/components/marketing/header";
import { MarketingFooter } from "@/components/marketing/footer";
import { PageHero } from "@/components/marketing/page-hero";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { formatINR } from "@/lib/money";
import { getPlans, TRIAL_DAYS } from "@/lib/plans";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Simple KAVERIA pricing: start with a 7-day free trial. NORMAL from ₹200/month. PRO and EXPERT plans configured for your business.",
};

const FAQ = [
  {
    q: "Do I need a card to start the trial?",
    a: `No. The ${TRIAL_DAYS}-day trial starts when your account is activated and requires no payment details.`,
  },
  {
    q: "What happens when my trial ends?",
    a: "Paid features lock, but your data is never deleted automatically. You can subscribe at any time and your workspace is restored exactly as it was.",
  },
  {
    q: "Can I change plans later?",
    a: "Yes. You can upgrade or downgrade. Changes apply from the confirmed billing period - your subscription page always shows the exact dates.",
  },
  {
    q: "How do I pay?",
    a: "Subscriptions are activated after a verified payment. The available payment methods are shown on your subscription page once the payment provider is configured for your account.",
  },
  {
    q: "Is there a yearly NORMAL plan?",
    a: "The 6-month NORMAL plan is ₹1,000. A 12-month NORMAL price is not confirmed yet, so it is not offered.",
  },
  {
    q: "What about PRO and EXPERT pricing?",
    a: "PRO and EXPERT are tailored per business and configured by the KAVERIA team. Contact us and we will set up the right plan for your operations.",
  },
];

export default function PricingPage() {
  const plans = getPlans();

  return (
    <>
      <MarketingHeader />
      <main id="main-content" className="flex-1">
        <PageHero
          eyebrow="Pricing"
          title="Simple plans that grow with you"
          description={`Every new business starts with a ${TRIAL_DAYS}-day free trial - all core features, no payment details. Continue on NORMAL, or scale to PRO and EXPERT.`}
        />

        <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6" aria-label="Plans">
          <div className="grid gap-5 lg:grid-cols-3">
            {plans.map((plan) => {
              const hasPrice = plan.price.monthlyPaise !== null;
              return (
                <div
                  key={plan.id}
                  className={`relative flex flex-col rounded-2xl border p-6 ${
                    plan.recommended
                      ? "border-electric-500/50 bg-electric-500/[0.06]"
                      : "border-ink-600 bg-ink-850/70"
                  }`}
                >
                  {plan.recommended ? (
                    <Badge tone="brand" className="absolute -top-2.5 left-5">
                      Recommended
                    </Badge>
                  ) : null}

                  <div className="mb-5 space-y-1.5">
                    <h2 className="font-display text-lg font-semibold tracking-wide text-mist-100">
                      {plan.name}
                    </h2>
                    <p className="min-h-10 text-sm text-mist-400">{plan.tagline}</p>
                  </div>

                  <div className="mb-5">
                    {hasPrice ? (
                      <>
                        <p className="font-display text-4xl font-semibold">
                          {formatINR(plan.price.monthlyPaise ?? 0, { compact: true })}
                          <span className="ml-1 text-sm font-normal text-mist-400">/ month</span>
                        </p>
                        {plan.price.sixMonthPaise ? (
                          <p className="mt-1 text-sm text-mist-400">
                            or {formatINR(plan.price.sixMonthPaise)} for 6 months
                          </p>
                        ) : null}
                      </>
                    ) : (
                      <>
                        <p className="font-display text-2xl font-semibold">Contact us</p>
                        <p className="mt-1 text-sm text-mist-400">
                          Configured for your business
                        </p>
                      </>
                    )}
                  </div>

                  <ul className="mb-6 flex-1 space-y-2.5">
                    {plan.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-2.5 text-sm text-mist-300">
                        <Check className="mt-0.5 size-3.5 shrink-0 text-success-400" aria-hidden="true" />
                        {item}
                      </li>
                    ))}
                  </ul>

                  <Link
                    href={hasPrice ? "/register" : "/contact"}
                    className={buttonStyles({
                      variant: plan.recommended ? "primary" : "secondary",
                      className: "w-full",
                    })}
                  >
                    {hasPrice ? `Start ${TRIAL_DAYS}-day free trial` : "Talk to us"}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </div>
              );
            })}
          </div>

          <p className="mt-6 text-center text-xs text-mist-500">
            Plan availability and limits are shown inside your subscription page. Prices for PRO and
            EXPERT are set per business. Nothing is charged during the free trial.
          </p>
        </section>

        <section className="mx-auto w-full max-w-3xl px-4 pb-20 sm:px-6" aria-labelledby="pricing-faq">
          <h2 id="pricing-faq" className="mb-6 text-center text-2xl font-semibold tracking-tight">
            Pricing questions
          </h2>
          <div className="space-y-3">
            {FAQ.map((item) => (
              <details
                key={item.q}
                className="group rounded-xl border border-ink-600 bg-ink-850/70 open:border-electric-500/30"
              >
                <summary className="flex cursor-pointer items-center justify-between gap-4 px-5 py-4 text-sm font-medium text-mist-100 [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <span className="text-mist-500 transition-transform group-open:rotate-45" aria-hidden="true">
                    +
                  </span>
                </summary>
                <p className="px-5 pb-4 text-sm leading-relaxed text-mist-400">{item.a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <MarketingFooter />
    </>
  );
}
