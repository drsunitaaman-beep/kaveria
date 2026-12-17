/**
 * Subscription and trial logic (pure - unit tested in tests/subscription.test.ts).
 *
 * States required by the product spec:
 *   trial | active | expired | payment_pending | cancelled
 *
 * Access rules:
 *  - An active subscription with a future period end always grants access.
 *  - Otherwise the 7-day trial grants access until it ends.
 *  - `payment_pending` never grants NEW access by itself - it is shown as a
 *    banner while the payment is verified server-side.
 *  - Expiry locks paid features but NEVER deletes data.
 */

export const TRIAL_DAYS = 7;

/** Grace period after a failed renewal before paid features lock. */
export const PAYMENT_GRACE_DAYS = 3;

export type EntitlementStatus =
  | "trial"
  | "active"
  | "expired"
  | "payment_pending"
  | "cancelled";

export interface EntitlementInput {
  trialEndsAt: string | Date | null;
  subscriptionStatus: "active" | "payment_pending" | "cancelled" | "expired" | null;
  currentPeriodEnd: string | Date | null;
  cancelAtPeriodEnd?: boolean;
}

export interface Entitlement {
  status: EntitlementStatus;
  hasAccess: boolean;
  trialDaysLeft: number;
  periodEndsInDays: number | null;
  /** Human explanation shown in the UI. */
  reason: string;
}

function toDate(value: string | Date | null): Date | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function daysBetween(from: Date, to: Date): number {
  return Math.ceil((to.getTime() - from.getTime()) / 86_400_000);
}

export function computeEntitlement(
  input: EntitlementInput,
  now: Date = new Date(),
): Entitlement {
  const trialEnd = toDate(input.trialEndsAt);
  const periodEnd = toDate(input.currentPeriodEnd);
  const status = input.subscriptionStatus;

  const trialDaysLeft =
    trialEnd && trialEnd > now ? daysBetween(now, trialEnd) : 0;
  const periodEndsInDays =
    periodEnd && periodEnd > now ? daysBetween(now, periodEnd) : null;

  if (status === "active" && periodEnd && periodEnd > now) {
    return {
      status: "active",
      hasAccess: true,
      trialDaysLeft,
      periodEndsInDays,
      reason: input.cancelAtPeriodEnd
        ? "Your subscription is active until the end of the paid period."
        : "Your subscription is active.",
    };
  }

  if (status === "cancelled" && periodEnd && periodEnd > now) {
    return {
      status: "cancelled",
      hasAccess: true,
      trialDaysLeft,
      periodEndsInDays,
      reason: "Cancelled - access continues until the end of the paid period.",
    };
  }

  if (status === "payment_pending" && periodEnd && periodEnd > now) {
    return {
      status: "payment_pending",
      hasAccess: true,
      trialDaysLeft,
      periodEndsInDays,
      reason: "A payment is awaiting verification. Access continues meanwhile.",
    };
  }

  if (trialEnd && trialEnd > now) {
    return {
      status: "trial",
      hasAccess: true,
      trialDaysLeft,
      periodEndsInDays,
      reason: `Free trial - ${trialDaysLeft} day${trialDaysLeft === 1 ? "" : "s"} left.`,
    };
  }

  if (status === "payment_pending") {
    return {
      status: "payment_pending",
      hasAccess: false,
      trialDaysLeft: 0,
      periodEndsInDays,
      reason: "A payment is being verified. Access resumes once it is confirmed.",
    };
  }

  return {
    status: "expired",
    hasAccess: false,
    trialDaysLeft: 0,
    periodEndsInDays,
    reason:
      status === "cancelled"
        ? "Your subscription was cancelled and the paid period has ended."
        : "Your trial has ended. Choose a plan to keep using paid features.",
  };
}

/** Trial end date from activation time. */
export function trialEndDate(activatedAt: Date, days = TRIAL_DAYS): Date {
  return new Date(activatedAt.getTime() + days * 86_400_000);
}
