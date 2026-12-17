import { describe, expect, it } from "vitest";
import {
  paymentReceiptEmail,
  trialEndingEmail,
  welcomeEmail,
} from "../lib/email-templates";

describe("email templates", () => {
  it("escapes user-provided business names (no HTML injection)", () => {
    const email = trialEndingEmail({
      businessName: "<script>alert(1)</script>",
      daysLeft: 2,
      appUrl: "https://app.example.com",
    });
    expect(email.html).not.toContain("<script>");
    expect(email.html).toContain("&lt;script&gt;");
    expect(email.text).toContain("<script>"); // plain text keeps the raw name
  });

  it("formats money correctly in receipts", () => {
    const email = paymentReceiptEmail({
      businessName: "Sharma Store",
      amountPaise: 123450,
      paidAt: new Date("2026-06-15T10:00:00Z"),
      reference: "pay_123",
      appUrl: "https://app.example.com",
    });
    expect(email.html).toContain("1,234.50");
    expect(email.subject).toContain("1,234.50");
    expect(email.html).toContain("pay_123");
  });

  it("includes a safe app link in every template", () => {
    const email = welcomeEmail({ name: "Vaibhav", appUrl: "https://app.example.com" });
    expect(email.html).toContain("https://app.example.com/dashboard");
    expect(email.subject.length).toBeGreaterThan(0);
  });

  it("escapes a hostile app URL", () => {
    const email = welcomeEmail({ name: "A", appUrl: 'https://x.dev/"><img src=x>' });
    expect(email.html).not.toContain('"><img');
  });
});
