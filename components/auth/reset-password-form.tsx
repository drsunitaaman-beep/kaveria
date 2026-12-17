"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/env";
import { passwordSchema, friendlyAuthError } from "@/lib/validation/auth";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function ResetPasswordForm() {
  const router = useRouter();
  const configured = isSupabaseConfigured();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError(null);

    const formData = new FormData(event.currentTarget);
    const password = formData.get("password");
    const confirmPassword = formData.get("confirmPassword");

    const parsed = passwordSchema.safeParse(password);
    if (!parsed.success) {
      setErrors({ password: parsed.error.issues[0]?.message ?? "Invalid password" });
      return;
    }
    if (password !== confirmPassword) {
      setErrors({ confirmPassword: "Passwords do not match" });
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password: parsed.data });
      if (error) {
        setServerError(friendlyAuthError(error.message));
        return;
      }
      // Force a fresh login with the new password.
      await supabase.auth.signOut();
      router.replace("/login?reset=success");
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {!configured ? (
        <Alert tone="warning" title="Authentication is not configured">
          Add your Supabase credentials to{" "}
          <code className="rounded bg-ink-800 px-1 py-0.5 text-xs">.env.local</code> first.
        </Alert>
      ) : null}
      {serverError ? <Alert tone="danger">{serverError}</Alert> : null}

      <Alert tone="info">
        Choose a strong new password. You will be signed out afterwards and can log in again.
      </Alert>

      <Field
        label="New password"
        htmlFor="reset-password"
        required
        hint="8+ characters, with a letter and a number"
        error={errors.password}
      >
        <Input
          id="reset-password"
          name="password"
          type="password"
          autoComplete="new-password"
          disabled={!configured || submitting}
          aria-invalid={Boolean(errors.password)}
        />
      </Field>

      <Field
        label="Confirm new password"
        htmlFor="reset-confirm"
        required
        error={errors.confirmPassword}
      >
        <Input
          id="reset-confirm"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          disabled={!configured || submitting}
          aria-invalid={Boolean(errors.confirmPassword)}
        />
      </Field>

      <Button type="submit" className="w-full" disabled={!configured || submitting}>
        {submitting ? "Updating..." : "Update password"}
      </Button>
    </form>
  );
}
