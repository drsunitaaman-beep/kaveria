"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { escapeHtml, isEmailConfigured, sendEmail } from "@/lib/email";
import { pruneRateLimits, rateLimit } from "@/lib/rate-limit";

export interface ContactFormState {
  status: "idle" | "success" | "error" | "unavailable";
  message: string;
  fieldErrors?: Partial<Record<"name" | "email" | "subject" | "message", string>>;
}

const contactSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(120),
  email: z.string().trim().email("Enter a valid email address").max(254),
  subject: z.string().trim().min(3, "Add a short subject").max(150),
  message: z.string().trim().min(10, "Tell us a little more").max(5000),
  // Honeypot: bots fill every field; humans never see this one.
  website: z.string().max(0).optional().or(z.literal("")),
});

export async function submitContactMessage(
  _prev: ContactFormState,
  formData: FormData,
): Promise<ContactFormState> {
  const parsed = contactSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    subject: formData.get("subject"),
    message: formData.get("message"),
    website: formData.get("website"),
  });

  if (!parsed.success) {
    const fieldErrors: ContactFormState["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if (field === "name" || field === "email" || field === "subject" || field === "message") {
        fieldErrors[field] ??= issue.message;
      }
    }
    return { status: "error", message: "Please fix the highlighted fields.", fieldErrors };
  }

  if (parsed.data.website) {
    // Silently accept honeypot hits so bots get no feedback.
    return { status: "success", message: "Thanks - your message has been received." };
  }

  const headerList = await headers();
  const ip = headerList.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  pruneRateLimits();
  const limited = rateLimit(`contact:${ip}`, { limit: 5, windowMs: 10 * 60 * 1000 });
  if (!limited.ok) {
    return {
      status: "error",
      message: `Too many messages. Please try again in ${limited.retryAfterSeconds} seconds.`,
    };
  }

  if (!isEmailConfigured()) {
    return {
      status: "unavailable",
      message:
        "Email delivery is not configured on this deployment yet. Please try again later or reach the team through the channels listed on this page.",
    };
  }

  const inbox = process.env.CONTACT_INBOX;
  if (!inbox) {
    return {
      status: "unavailable",
      message:
        "Email delivery is not configured on this deployment yet. Please try again later.",
    };
  }

  const { name, email, subject, message } = parsed.data;
  const result = await sendEmail({
    to: inbox,
    replyTo: email,
    subject: `[Contact] ${subject}`,
    text: `From: ${name} <${email}>\n\n${message}`,
    html: `
      <h2>New contact message</h2>
      <p><strong>From:</strong> ${escapeHtml(name)} &lt;${escapeHtml(email)}&gt;</p>
      <p><strong>Subject:</strong> ${escapeHtml(subject)}</p>
      <hr />
      <p style="white-space: pre-wrap">${escapeHtml(message)}</p>
    `,
  });

  if (!result.ok) {
    return {
      status: "error",
      message: "We could not deliver your message right now. Please try again in a few minutes.",
    };
  }

  return {
    status: "success",
    message: "Thanks - your message has been sent. We will reply to your email.",
  };
}
