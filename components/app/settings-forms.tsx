"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import type { ActionResult } from "@/lib/actions/types";

const initial: ActionResult = { ok: true, message: "" };

function Submit({ label, variant = "primary" }: { label: string; variant?: "primary" | "secondary" | "danger" }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant={variant} disabled={pending}>
      {pending ? "Working..." : label}
    </Button>
  );
}

export function ProfileForm({
  action,
  defaultName,
  defaultPhone,
}: {
  action: (prev: ActionResult, formData: FormData) => Promise<ActionResult>;
  defaultName: string;
  defaultPhone: string;
}) {
  const [state, formAction] = useActionState(action, initial);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="space-y-4">
      {state.message ? <Alert tone={state.ok ? "success" : "danger"}>{state.message}</Alert> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" htmlFor="profile-name" required error={errors.fullName}>
          <Input id="profile-name" name="fullName" defaultValue={defaultName} maxLength={120} />
        </Field>
        <Field label="Phone" htmlFor="profile-phone" error={errors.phone} hint="Optional">
          <Input id="profile-phone" name="phone" type="tel" defaultValue={defaultPhone} maxLength={20} />
        </Field>
      </div>
      <Submit label="Save profile" />
    </form>
  );
}

export interface BusinessDefaults {
  name: string;
  phone: string;
  email: string;
  address: string;
  gstin: string;
  invoicePrefix: string;
  taxPercent: string;
  taxInclusive: boolean;
  lowStockDefault: string;
}

export function BusinessSettingsForm({
  action,
  defaults,
}: {
  action: (prev: ActionResult, formData: FormData) => Promise<ActionResult>;
  defaults: BusinessDefaults;
}) {
  const [state, formAction] = useActionState(action, initial);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="space-y-4">
      {state.message ? <Alert tone={state.ok ? "success" : "danger"}>{state.message}</Alert> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Business name" htmlFor="biz-name" required error={errors.name}>
          <Input id="biz-name" name="name" defaultValue={defaults.name} maxLength={160} />
        </Field>
        <Field label="Invoice prefix" htmlFor="biz-prefix" required error={errors.invoicePrefix} hint="e.g. INV → INV-000001">
          <Input id="biz-prefix" name="invoicePrefix" defaultValue={defaults.invoicePrefix} maxLength={12} />
        </Field>
        <Field label="Phone" htmlFor="biz-phone" error={errors.phone}>
          <Input id="biz-phone" name="phone" type="tel" defaultValue={defaults.phone} maxLength={20} />
        </Field>
        <Field label="Email" htmlFor="biz-email" error={errors.email}>
          <Input id="biz-email" name="email" type="email" defaultValue={defaults.email} maxLength={254} />
        </Field>
        <Field label="Address" htmlFor="biz-address" error={errors.address} className="sm:col-span-2">
          <Input id="biz-address" name="address" defaultValue={defaults.address} maxLength={500} />
        </Field>
        <Field label="GSTIN" htmlFor="biz-gstin" error={errors.gstin} hint="Optional - shown on invoices">
          <Input id="biz-gstin" name="gstin" defaultValue={defaults.gstin} maxLength={20} />
        </Field>
        <Field label="Default tax %" htmlFor="biz-tax" error={errors.taxPercent}>
          <Input id="biz-tax" name="taxPercent" inputMode="decimal" defaultValue={defaults.taxPercent} />
        </Field>
        <Field label="Default low-stock threshold" htmlFor="biz-lowstock" error={errors.lowStockDefault}>
          <Input id="biz-lowstock" name="lowStockDefault" inputMode="decimal" defaultValue={defaults.lowStockDefault} />
        </Field>
        <label className="flex items-center gap-2 self-end pb-2 text-sm text-mist-300">
          <input
            type="checkbox"
            name="taxInclusive"
            defaultChecked={defaults.taxInclusive}
            className="size-4 accent-electric-500"
          />
          Prices already include tax
        </label>
      </div>
      <Submit label="Save business settings" />
    </form>
  );
}

export function ChangePasswordForm({ email }: { email: string }) {
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    const formData = new FormData(event.currentTarget);
    const current = String(formData.get("currentPassword") ?? "");
    const next = String(formData.get("newPassword") ?? "");
    const confirm = String(formData.get("confirmPassword") ?? "");

    if (next.length < 8 || !/[a-zA-Z]/.test(next) || !/\d/.test(next)) {
      setMessage({ ok: false, text: "Use at least 8 characters with a letter and a number." });
      return;
    }
    if (next !== confirm) {
      setMessage({ ok: false, text: "The new passwords do not match." });
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();
      // Verify the current password before changing anything.
      const { error: verifyError } = await supabase.auth.signInWithPassword({ email, password: current });
      if (verifyError) {
        setMessage({ ok: false, text: "Your current password is not correct." });
        return;
      }
      const { error } = await supabase.auth.updateUser({ password: next });
      if (error) {
        setMessage({ ok: false, text: "Could not update the password. Try again." });
        return;
      }
      setMessage({ ok: true, text: "Password updated. Keep it safe - it is never shown to us." });
      event.currentTarget.reset();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {message ? <Alert tone={message.ok ? "success" : "danger"}>{message.text}</Alert> : null}
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Current password" htmlFor="current-password" required>
          <Input id="current-password" name="currentPassword" type="password" autoComplete="current-password" />
        </Field>
        <Field label="New password" htmlFor="new-password" required hint="8+ chars, letter and number">
          <Input id="new-password" name="newPassword" type="password" autoComplete="new-password" />
        </Field>
        <Field label="Confirm new password" htmlFor="confirm-password" required>
          <Input id="confirm-password" name="confirmPassword" type="password" autoComplete="new-password" />
        </Field>
      </div>
      <Button type="submit" variant="secondary" disabled={submitting}>
        {submitting ? "Updating..." : "Update password"}
      </Button>
    </form>
  );
}

export function DeleteAccountRequestForm({
  action,
}: {
  action: (prev: ActionResult, formData: FormData) => Promise<ActionResult>;
}) {
  const [state, formAction] = useActionState(action, initial);

  return (
    <details className="rounded-xl border border-danger-500/25 bg-danger-500/5 p-4">
      <summary className="cursor-pointer list-none text-sm font-medium text-danger-400 [&::-webkit-details-marker]:hidden">
        Request account deletion
      </summary>
      <div className="mt-2 space-y-3 text-xs text-mist-400">
        <p>
          Deletion is permanent and follows an identity check and a documented retention process.
          Export what you need first - after deletion completes, data cannot be recovered.
        </p>
        {state.message ? <Alert tone={state.ok ? "success" : "danger"}>{state.message}</Alert> : null}
        <form action={formAction}>
          <Submit label="Send deletion request" variant="danger" />
        </form>
      </div>
    </details>
  );
}
