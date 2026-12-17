"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { friendlyAuthError, loginSchema } from "@/lib/validation/auth";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { isSupabaseConfigured } from "@/lib/env";

const initialErrors: Record<string, string> = {};

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [errors, setErrors] = useState(initialErrors);
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const configured = isSupabaseConfigured();

  // Only allow internal redirects - never trust ?next= blindly (open redirect).
  const nextParam = searchParams.get("next") ?? "/dashboard";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/dashboard";

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError(null);

    const formData = new FormData(event.currentTarget);
    const parsed = loginSchema.safeParse({
      email: formData.get("email"),
      password: formData.get("password"),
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
      const { error } = await supabase.auth.signInWithPassword(parsed.data);
      if (error) {
        setServerError(friendlyAuthError(error.message));
        return;
      }
      router.replace(next);
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {!configured ? (
        <Alert tone="warning" title="Authentication is not configured">
          This deployment has no Supabase credentials yet. Add
          {" "}
          <code className="rounded bg-ink-800 px-1 py-0.5 text-xs">
            NEXT_PUBLIC_SUPABASE_URL
          </code>
          {" "}
          and
          {" "}
          <code className="rounded bg-ink-800 px-1 py-0.5 text-xs">
            NEXT_PUBLIC_SUPABASE_ANON_KEY
          </code>
          {" "}
          to <code className="rounded bg-ink-800 px-1 py-0.5 text-xs">.env.local</code>.
        </Alert>
      ) : null}

      {serverError ? <Alert tone="danger">{serverError}</Alert> : null}

      <Field label="Email" htmlFor="login-email" required error={errors.email}>
        <Input
          id="login-email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@business.com"
          disabled={!configured || submitting}
          aria-invalid={Boolean(errors.email)}
        />
      </Field>

      <Field label="Password" htmlFor="login-password" required error={errors.password}>
        <Input
          id="login-password"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="Your password"
          disabled={!configured || submitting}
          aria-invalid={Boolean(errors.password)}
        />
      </Field>

      <div className="flex items-center justify-between text-sm">
        <span className="text-mist-500"> </span>
        <Link href="/forgot-password" className="text-electric-300 hover:underline">
          Forgot password?
        </Link>
      </div>

      <Button type="submit" className="w-full" disabled={!configured || submitting}>
        {submitting ? "Signing in..." : "Sign in"}
      </Button>

      <p className="text-center text-sm text-mist-400">
        New to KAVERIA?{" "}
        <Link href="/register" className="font-medium text-electric-300 hover:underline">
          Create an account
        </Link>
      </p>
    </form>
  );
}
