"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/env";
import { emailSchema } from "@/lib/validation/auth";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function ResendVerificationForm() {
  const configured = isSupabaseConfigured();
  const [message, setMessage] = useState<{ tone: "success" | "danger"; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const parsed = emailSchema.safeParse(formData.get("email"));
    if (!parsed.success) {
      setMessage({ tone: "danger", text: "Enter a valid email address." });
      return;
    }
    setSubmitting(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: parsed.data,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/confirm?next=/onboarding`,
        },
      });
      if (error) {
        setMessage({
          tone: "danger",
          text:
            error.message.toLowerCase().includes("rate limit")
              ? "Too many requests. Try again in a minute."
              : "We could not resend the email. Check the address and try again.",
        });
        return;
      }
      setMessage({
        tone: "success",
        text: "If the account needs verification, a new email is on its way.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {message ? <Alert tone={message.tone}>{message.text}</Alert> : null}
      <Field label="Email" htmlFor="verify-email" required>
        <Input
          id="verify-email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@business.com"
          disabled={!configured || submitting}
        />
      </Field>
      <Button type="submit" variant="secondary" className="w-full" disabled={!configured || submitting}>
        {submitting ? "Sending..." : "Resend verification email"}
      </Button>
    </form>
  );
}
