/**
 * Subscription plan catalogue.
 *
 * Confirmed pricing (the only prices shown in the product):
 *   NORMAL - ₹200 / month, ₹1,000 / 6 months
 *
 * PRO and EXPERT prices are intentionally NOT hardcoded. They are read from
 * environment variables so the business can configure them without a code
 * change. When unset, the pricing page shows "Contact us" instead of
 * inventing a number.
 *
 * The NORMAL 12-month price is not confirmed, so no yearly NORMAL price is
 * offered anywhere in the UI.
 */

export type PlanId = "normal" | "pro" | "expert";

export interface PlanPrice {
  /** Integer paise. */
  monthlyPaise: number | null;
  sixMonthPaise: number | null;
}

export interface Plan {
  id: PlanId;
  name: string;
  tagline: string;
  highlights: readonly string[];
  price: PlanPrice;
  recommended?: boolean;
}

function envPaise(name: string): number | null {
  const raw = process.env[name];
  if (!raw) return null;
  const value = Number(raw);
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

export function getPlans(): readonly Plan[] {
  return [
    {
      id: "normal",
      name: "NORMAL",
      tagline: "Core business management for everyday operations.",
      highlights: [
        "Dashboard, inventory and billing",
        "Customers, orders and suppliers",
        "Expenses, payments and basic reports",
        "Staff roles and tasks",
        "Offline-first billing",
      ],
      price: {
        monthlyPaise: 20_000, // ₹200
        sixMonthPaise: 100_000, // ₹1,000
      },
    },
    {
      id: "pro",
      name: "PRO",
      tagline: "Advanced reports and automation for growing businesses.",
      highlights: [
        "Everything in NORMAL",
        "Advanced reports and analytics",
        "More automation and additional business capabilities",
        "Higher usage limits",
      ],
      price: {
        monthlyPaise: envPaise("PLAN_PRO_MONTHLY_PAISE"),
        sixMonthPaise: envPaise("PLAN_PRO_SIX_MONTH_PAISE"),
      },
      recommended: true,
    },
    {
      id: "expert",
      name: "EXPERT",
      tagline: "Extended analytics and tooling for established operations.",
      highlights: [
        "Everything in PRO",
        "Advanced analytics",
        "Extended automation",
        "Higher usage limits",
        "Additional business tools",
      ],
      price: {
        monthlyPaise: envPaise("PLAN_EXPERT_MONTHLY_PAISE"),
        sixMonthPaise: envPaise("PLAN_EXPERT_SIX_MONTH_PAISE"),
      },
    },
  ] as const;
}

export const TRIAL_DAYS = 7;

export function planById(id: string): Plan | undefined {
  return getPlans().find((plan) => plan.id === id);
}
