"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MailCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/env";
import { friendlyAuthError, registerSchema } from "@/lib/validation/auth";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function RegisterForm() {
  const router = useRouter();
  const configured = isSupabaseConfigured();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [awaitingVerification, setAwaitingVerification] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError(null);

    const formData = new FormData(event.currentTarget);
    const parsed = registerSchema.safeParse({
      fullName: formData.get("fullName"),
      businessName: formData.get("businessName"),
      email: formData.get("email"),
      password: formData.get("password"),
      confirmPassword: formData.get("confirmPassword"),
      acceptTerms: formData.get("acceptTerms") === "on",
    });

    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        fieldErrors[String(issue.path[0])] ??= issue.message;
      }
      setErrors(fieldErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: {
          data: {
            full_name: parsed.data.fullName,
            business_name: parsed.data.businessName,
          },
          emailRedirectTo: `${window.location.origin}/auth/confirm?next=/onboarding`,
        },
      });

      if (error) {
        setServerError(friendlyAuthError(error.message));
        return;
      }

      if (data.session) {
        // Email confirmation is disabled in this project - go straight in.
        router.replace("/onboarding");
        router.refresh();
      } else {
        setAwaitingVerification(parsed.data.email);
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (awaitingVerification) {
    return (
      <div className="space-y-4">
        <div className="flex size-12 items-center justify-center rounded-full bg-electric-500/10 text-electric-300">
          <MailCheck className="size-6" aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <h2 className="font-display text-xl font-semibold text-mist-100">Verify your email</h2>
          <p className="text-sm text-mist-400">
            We sent a verification link to{" "}
            <span className="font-medium text-mist-200">{awaitingVerification}</span>. Open it to
            activate your workspace, then come back and sign in.
          </p>
        </div>
        <Alert tone="info">
          Did not receive it? Check spam, or{" "}
          <Link href="/verify-email" className="text-electric-300 underline">
            resend the verification email
          </Link>
          .
        </Alert>
        <Link href="/login" className="block">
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
          Add your Supabase URL and anon key to{" "}
          <code className="rounded bg-ink-800 px-1 py-0.5 text-xs">.env.local</code> to enable
          account creation.
        </Alert>
      ) : null}

      {serverError ? <Alert tone="danger">{serverError}</Alert> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Your name" htmlFor="register-name" required error={errors.fullName}>
          <Input
            id="register-name"
            name="fullName"
            autoComplete="name"
            placeholder="Full name"
            disabled={!configured || submitting}
            aria-invalid={Boolean(errors.fullName)}
          />
        </Field>
        <Field
          label="Business name"
          htmlFor="register-business"
          required
          error={errors.businessName}
        >
          <Input
            id="register-business"
            name="businessName"
            autoComplete="organization"
            placeholder="e.g. Sharma General Store"
            disabled={!configured || submitting}
            aria-invalid={Boolean(errors.businessName)}
          />
        </Field>
      </div>

      <Field label="Email" htmlFor="register-email" required error={errors.email}>
        <Input
          id="register-email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@business.com"
          disabled={!configured || submitting}
          aria-invalid={Boolean(errors.email)}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Password"
          htmlFor="register-password"
          required
          hint="8+ characters, with a letter and a number"
          error={errors.password}
        >
          <Input
            id="register-password"
            name="password"
            type="password"
            autoComplete="new-password"
            disabled={!configured || submitting}
            aria-invalid={Boolean(errors.password)}
          />
        </Field>
        <Field
          label="Confirm password"
          htmlFor="register-confirm"
          required
          error={errors.confirmPassword}
        >
          <Input
            id="register-confirm"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            disabled={!configured || submitting}
            aria-invalid={Boolean(errors.confirmPassword)}
          />
        </Field>
      </div>

      <div className="space-y-1.5">
        <label className="flex items-start gap-2.5 text-sm text-mist-300">
          <input
            type="checkbox"
            name="acceptTerms"
            className="mt-0.5 size-4 rounded border-ink-500 bg-ink-900 accent-electric-500"
            disabled={!configured || submitting}
            aria-invalid={Boolean(errors.acceptTerms)}
          />
          <span>
            I agree to the{" "}
            <Link href="/legal/terms" className="text-electric-300 hover:underline">
              Terms & Conditions
            </Link>{" "}
            and{" "}
            <Link href="/legal/privacy" className="text-electric-300 hover:underline">
              Privacy Policy
            </Link>
            .
          </span>
        </label>
        {errors.acceptTerms ? (
          <p role="alert" className="text-xs text-danger-400">
            {errors.acceptTerms}
          </p>
        ) : null}
      </div>

      <Button type="submit" className="w-full" disabled={!configured || submitting}>
        {submitting ? "Creating account..." : "Create account & start free trial"}
      </Button>

      <p className="text-center text-sm text-mist-400">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-electric-300 hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}
