/**
 * Transactional email delivery.
 *
 * Provider: Resend (HTTP API - no SDK dependency needed).
 * Required environment variables (server-side only):
 *   RESEND_API_KEY   re_...
 *   EMAIL_FROM       e.g. "KAVERIA <no-reply@yourdomain.com>"
 *
 * If either is missing we return `not_configured` - we NEVER pretend an
 * email was delivered. The domain must be verified with the provider and
 * SPF/DKIM/DMARC configured before production sending.
 */

export interface EmailMessage {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
}

export type EmailResult =
  | { ok: true; id: string }
  | { ok: false; reason: "not_configured" | "provider_error" | "invalid" };

const RESEND_ENDPOINT = "https://api.resend.com/emails";

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

/** Escapes user-provided text before it is placed in email HTML. */
export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export async function sendEmail(message: EmailMessage): Promise<EmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;

  if (!apiKey || !from) return { ok: false, reason: "not_configured" };

  const recipients = Array.isArray(message.to) ? message.to : [message.to];
  if (recipients.length === 0 || recipients.some((r) => !r.includes("@"))) {
    return { ok: false, reason: "invalid" };
  }

  try {
    const response = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: recipients,
        subject: message.subject,
        html: message.html,
        text: message.text,
        reply_to: message.replyTo,
      }),
      // Never let a hung provider block a request forever.
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
      // Log status only - never the API key or message contents.
      console.error(`[email] provider responded ${response.status}`);
      return { ok: false, reason: "provider_error" };
    }

    const data = (await response.json()) as { id?: string };
    return { ok: true, id: data.id ?? "unknown" };
  } catch (error) {
    console.error(
      "[email] delivery failed:",
      error instanceof Error ? error.name : "unknown error",
    );
    return { ok: false, reason: "provider_error" };
  }
}
