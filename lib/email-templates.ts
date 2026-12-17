/**
 * Transactional email templates.
 *
 * Every template returns { subject, html, text } ready for sendEmail().
 * Dynamic values are ALWAYS escaped before entering HTML. Money uses the
 * same integer-paise formatter as the app.
 */
import { escapeHtml } from "@/lib/email";
import { formatINR } from "@/lib/money";
import { formatDate } from "@/lib/utils";

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

function shell({
  title,
  bodyHtml,
  appUrl,
  footerNote,
}: {
  title: string;
  bodyHtml: string;
  appUrl: string;
  footerNote?: string;
}): string {
  const safeUrl = escapeHtml(appUrl);
  return `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:0;background:#f2f5fb;font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr><td align="center" style="padding:32px 16px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e2e8f4;border-radius:14px;">
          <tr><td style="padding:26px 32px 4px;">
            <a href="${safeUrl}" style="text-decoration:none;font-size:16px;font-weight:700;letter-spacing:4px;color:#0a101d;">KAVERIA</a>
          </td></tr>
          <tr><td style="padding:10px 32px 0;">
            <h1 style="margin:0 0 14px;font-size:20px;line-height:1.3;color:#0a101d;">${escapeHtml(title)}</h1>
          </td></tr>
          <tr><td style="padding:0 32px 30px;color:#3c4a63;font-size:14px;line-height:1.65;">
            ${bodyHtml}
          </td></tr>
        </table>
        <p style="margin:18px 0 0;font-size:12px;color:#8a94a8;">
          KAVERIA · Business, Simplified.
          ${footerNote ? `<br />${escapeHtml(footerNote)}` : ""}
        </p>
      </td></tr>
    </table>
  </body>
</html>`;
}

function button(label: string, href: string): string {
  return `<p style="margin:20px 0;">
    <a href="${escapeHtml(href)}" style="background:#3d6bff;color:#ffffff;text-decoration:none;padding:11px 22px;border-radius:8px;font-weight:600;display:inline-block;">${escapeHtml(label)}</a>
  </p>`;
}

function p(text: string): string {
  return `<p style="margin:0 0 12px;">${escapeHtml(text)}</p>`;
}

// ---------------------------------------------------------------------------
// Account & security
// ---------------------------------------------------------------------------

export function welcomeEmail({ name, appUrl }: { name: string | null; appUrl: string }): RenderedEmail {
  const display = name?.trim() || "there";
  return {
    subject: "Welcome to KAVERIA - Business, Simplified.",
    html: shell({
      title: `Welcome, ${display}`,
      appUrl,
      bodyHtml: [
        p("Your KAVERIA account is ready. Your 7-day free trial starts when you create your business workspace - no payment details needed."),
        p("Inside your workspace you can manage inventory, bill customers, track orders and see real reports."),
        button("Open KAVERIA", `${appUrl}/dashboard`),
        p("Didn't create this account? Reply to this email and we will look into it."),
      ].join(""),
    }),
    text: `Welcome to KAVERIA, ${display}!\n\nYour account is ready and your 7-day free trial starts when you create your business workspace.\n\nOpen KAVERIA: ${appUrl}/dashboard\n\nDidn't create this account? Reply to this email.`,
  };
}

export function newLoginEmail({ when, appUrl }: { when: Date; appUrl: string }): RenderedEmail {
  const time = formatDate(when, { dateStyle: "medium", timeStyle: "short" });
  return {
    subject: "New sign-in to your KAVERIA account",
    html: shell({
      title: "New sign-in to your account",
      appUrl,
      bodyHtml: [
        p(`We noticed a sign-in to your KAVERIA account on ${time}.`),
        p("If this was you, no action is needed. If it wasn't, change your password immediately and sign out of all devices."),
        button("Review security settings", `${appUrl}/settings/security`),
      ].join(""),
    }),
    text: `New sign-in to your KAVERIA account on ${time}.\n\nIf this wasn't you, change your password and sign out of all devices: ${appUrl}/settings/security`,
  };
}

export function securityAlertEmail({ summary, appUrl }: { summary: string; appUrl: string }): RenderedEmail {
  return {
    subject: "Security alert for your KAVERIA account",
    html: shell({
      title: "Security alert",
      appUrl,
      bodyHtml: [
        p(summary),
        p("If you did not expect this, change your password now and sign out everywhere."),
        button("Open security settings", `${appUrl}/settings/security`),
      ].join(""),
    }),
    text: `Security alert: ${summary}\n\nIf unexpected, change your password and sign out everywhere: ${appUrl}/settings/security`,
  };
}

// ---------------------------------------------------------------------------
// Subscription lifecycle
// ---------------------------------------------------------------------------

export function trialEndingEmail({
  businessName,
  daysLeft,
  appUrl,
}: {
  businessName: string;
  daysLeft: number;
  appUrl: string;
}): RenderedEmail {
  return {
    subject: `Your KAVERIA trial ends in ${daysLeft} day${daysLeft === 1 ? "" : "s"}`,
    html: shell({
      title: "Your free trial is ending soon",
      appUrl,
      bodyHtml: [
        p(`The 7-day trial for ${businessName} ends in ${daysLeft} day${daysLeft === 1 ? "" : "s"}.`),
        p("When it ends, paid features lock - but your data is never deleted. Choose a plan to keep working without interruption."),
        button("Choose a plan", `${appUrl}/subscription`),
      ].join(""),
    }),
    text: `The KAVERIA trial for ${businessName} ends in ${daysLeft} day(s). Choose a plan: ${appUrl}/subscription\nYour data is never deleted when a trial ends.`,
  };
}

export function renewalSoonEmail({
  businessName,
  date,
  appUrl,
}: {
  businessName: string;
  date: Date;
  appUrl: string;
}): RenderedEmail {
  const when = formatDate(date, { dateStyle: "long" });
  return {
    subject: "Your KAVERIA subscription renews soon",
    html: shell({
      title: "Renewal coming up",
      appUrl,
      bodyHtml: [
        p(`The subscription for ${businessName} is due on ${when}.`),
        p("Make sure your payment method is ready to avoid interruption. You can also cancel - access continues until the end of the paid period."),
        button("Manage subscription", `${appUrl}/subscription`),
      ].join(""),
    }),
    text: `The KAVERIA subscription for ${businessName} is due on ${when}. Manage it: ${appUrl}/subscription`,
  };
}

export function subscriptionConfirmedEmail({
  businessName,
  planName,
  periodEnd,
  appUrl,
}: {
  businessName: string;
  planName: string;
  periodEnd: Date;
  appUrl: string;
}): RenderedEmail {
  const until = formatDate(periodEnd, { dateStyle: "long" });
  return {
    subject: `Your KAVERIA ${planName} plan is active`,
    html: shell({
      title: "Subscription confirmed",
      appUrl,
      bodyHtml: [
        p(`${businessName} is now on the ${planName} plan, active until ${until}.`),
        button("Open your workspace", `${appUrl}/dashboard`),
      ].join(""),
    }),
    text: `${businessName} is on the KAVERIA ${planName} plan until ${until}. Open: ${appUrl}/dashboard`,
  };
}

export function paymentReceiptEmail({
  businessName,
  amountPaise,
  paidAt,
  reference,
  appUrl,
}: {
  businessName: string;
  amountPaise: number;
  paidAt: Date;
  reference: string;
  appUrl: string;
}): RenderedEmail {
  const amount = formatINR(amountPaise);
  const when = formatDate(paidAt, { dateStyle: "long" });
  return {
    subject: `KAVERIA payment receipt - ${amount}`,
    html: shell({
      title: "Payment received",
      appUrl,
      bodyHtml: [
        p(`Thank you. We received ${amount} for ${businessName} on ${when}.`),
        p(`Reference: ${reference}`),
        p("This receipt is for your records. Tax invoices are issued as required by applicable law."),
        button("View subscription", `${appUrl}/subscription`),
      ].join(""),
    }),
    text: `Payment received: ${amount} for ${businessName} on ${when}. Reference: ${reference}.`,
  };
}

export function cancellationConfirmedEmail({
  businessName,
  accessUntil,
  appUrl,
}: {
  businessName: string;
  accessUntil: Date | null;
  appUrl: string;
}): RenderedEmail {
  const until = accessUntil ? formatDate(accessUntil, { dateStyle: "long" }) : null;
  return {
    subject: "Your KAVERIA subscription has been cancelled",
    html: shell({
      title: "Subscription cancelled",
      appUrl,
      bodyHtml: [
        p(`${businessName} will not renew.`),
        p(
          until
            ? `You keep access until ${until}. After that, paid features lock but your data is preserved and can be exported.`
            : "Paid features are locked, but your data is preserved and can be exported.",
        ),
        button("Export your data", `${appUrl}/subscription`),
      ].join(""),
    }),
    text: `The KAVERIA subscription for ${businessName} was cancelled.${until ? ` Access continues until ${until}.` : ""} Your data is preserved and exportable: ${appUrl}/subscription`,
  };
}

export function subscriptionExpiredEmail({
  businessName,
  appUrl,
}: {
  businessName: string;
  appUrl: string;
}): RenderedEmail {
  return {
    subject: "Your KAVERIA subscription has ended - your data is safe",
    html: shell({
      title: "Your subscription has ended",
      appUrl,
      bodyHtml: [
        p(`Paid features for ${businessName} are locked, but nothing was deleted.`),
        p("Renew any time and your workspace opens exactly as you left it."),
        button("Renew now", `${appUrl}/subscription`),
      ].join(""),
    }),
    text: `Paid features for ${businessName} are locked. Nothing was deleted - renew any time: ${appUrl}/subscription`,
  };
}
