import { describe, expect, it } from "vitest";
import { computeEntitlement, trialEndDate } from "../lib/subscription";

const NOW = new Date("2026-06-15T10:00:00Z");
const day = 86_400_000;

describe("computeEntitlement", () => {
  it("grants access during the trial", () => {
    const result = computeEntitlement(
      {
        trialEndsAt: new Date(NOW.getTime() + 3 * day).toISOString(),
        subscriptionStatus: null,
        currentPeriodEnd: null,
      },
      NOW,
    );
    expect(result.status).toBe("trial");
    expect(result.hasAccess).toBe(true);
    expect(result.trialDaysLeft).toBe(3);
  });

  it("locks access when the trial has ended and there is no subscription", () => {
    const result = computeEntitlement(
      {
        trialEndsAt: new Date(NOW.getTime() - day).toISOString(),
        subscriptionStatus: null,
        currentPeriodEnd: null,
      },
      NOW,
    );
    expect(result.status).toBe("expired");
    expect(result.hasAccess).toBe(false);
  });

  it("grants access for an active paid period", () => {
    const result = computeEntitlement(
      {
        trialEndsAt: new Date(NOW.getTime() - 10 * day).toISOString(),
        subscriptionStatus: "active",
        currentPeriodEnd: new Date(NOW.getTime() + 20 * day).toISOString(),
      },
      NOW,
    );
    expect(result.status).toBe("active");
    expect(result.hasAccess).toBe(true);
    expect(result.periodEndsInDays).toBe(20);
  });

  it("keeps access until the period ends after cancellation", () => {
    const result = computeEntitlement(
      {
        trialEndsAt: null,
        subscriptionStatus: "cancelled",
        currentPeriodEnd: new Date(NOW.getTime() + 5 * day).toISOString(),
      },
      NOW,
    );
    expect(result.status).toBe("cancelled");
    expect(result.hasAccess).toBe(true);
  });

  it("expires a cancelled subscription after the period", () => {
    const result = computeEntitlement(
      {
        trialEndsAt: null,
        subscriptionStatus: "cancelled",
        currentPeriodEnd: new Date(NOW.getTime() - day).toISOString(),
      },
      NOW,
    );
    expect(result.hasAccess).toBe(false);
    expect(result.status).toBe("expired");
  });

  it("does not grant new access for payment_pending without a period", () => {
    const result = computeEntitlement(
      {
        trialEndsAt: new Date(NOW.getTime() - day).toISOString(),
        subscriptionStatus: "payment_pending",
        currentPeriodEnd: null,
      },
      NOW,
    );
    expect(result.status).toBe("payment_pending");
    expect(result.hasAccess).toBe(false);
  });

  it("treats an expired paid period as no access", () => {
    const result = computeEntitlement(
      {
        trialEndsAt: null,
        subscriptionStatus: "active",
        currentPeriodEnd: new Date(NOW.getTime() - day).toISOString(),
      },
      NOW,
    );
    expect(result.hasAccess).toBe(false);
  });

  it("handles invalid dates safely", () => {
    const result = computeEntitlement(
      { trialEndsAt: "not-a-date", subscriptionStatus: null, currentPeriodEnd: null },
      NOW,
    );
    expect(result.hasAccess).toBe(false);
  });
});

describe("trialEndDate", () => {
  it("adds seven days", () => {
    expect(trialEndDate(NOW).getTime() - NOW.getTime()).toBe(7 * day);
  });
});
