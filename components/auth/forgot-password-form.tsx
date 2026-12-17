"use client";

import { useState } from "react";
import Link from "next/link";
import { MailCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/env";
import { emailSchema } from "@/lib/validation/auth";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function ForgotPasswordForm() {
  const configured = isSupabaseConfigured();
  const [error, setError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError(null);

    const formData = new FormData(event.currentTarget);
    const parsed = emailSchema.safeParse(formData.get("email"));
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter a valid email");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const supabase = createClient();
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(parsed.data, {
        redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
      });
      if (resetError && resetError.message.toLowerCase().includes("rate limit")) {
        setServerError("Too many requests. Please wait a minute and try again.");
        return;
      }
      // Always show the same confirmation whether or not the account exists -
      // this prevents attackers from discovering which emails are registered.
      setSentTo(parsed.data);
    } finally {
      setSubmitting(false);
    }
  }

  if (sentTo) {
    return (
      <div className="space-y-4">
        <div className="flex size-12 items-center justify-center rounded-full bg-electric-500/10 text-electric-300">
          <MailCheck className="size-6" aria-hidden="true" />
        </div>
        <h2 className="font-display text-xl font-semibold text-mist-100">Check your email</h2>
        <p className="text-sm text-mist-400">
          If an account exists for <span className="font-medium text-mist-200">{sentTo}</span>,
          a password reset link is on its way. The link expires shortly for your security.
        </p>
        <Link href="/login">
          <Button variant="secondary" className="w-full">
            Back to sign in
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {!configured ? (
        <Alert tone="warning" title="Authentication is not configured">
          Add your Supabase credentials to{" "}
          <code className="rounded bg-ink-800 px-1 py-0.5 text-xs">.env.local</code> to enable
          password recovery.
        </Alert>
      ) : null}
      {serverError ? <Alert tone="danger">{serverError}</Alert> : null}

      <Field
        label="Email"
        htmlFor="forgot-email"
        required
        error={error ?? undefined}
        hint="We will send a secure reset link if the account exists."
      >
        <Input
          id="forgot-email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@business.com"
          disabled={!configured || submitting}
          aria-invalid={Boolean(error)}
        />
      </Field>

      <Button type="submit" className="w-full" disabled={!configured || submitting}>
        {submitting ? "Sending..." : "Send reset link"}
      </Button>

      <p className="text-center text-sm text-mist-400">
        Remembered it?{" "}
        <Link href="/login" className="font-medium text-electric-300 hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}
