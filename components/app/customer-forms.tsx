"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
import type { ActionResult } from "@/lib/actions/types";

const initial: ActionResult = { ok: true, message: "" };

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? "Saving..." : label}
    </Button>
  );
}

export interface CustomerDefaults {
  name?: string;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  notes?: string | null;
}

export function CustomerForm({
  action,
  defaults = {},
  submitLabel,
}: {
  action: (prev: ActionResult, formData: FormData) => Promise<ActionResult>;
  defaults?: CustomerDefaults;
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, initial);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="space-y-4">
      {state.message ? <Alert tone={state.ok ? "success" : "danger"}>{state.message}</Alert> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" htmlFor="customer-name" required error={errors.name}>
          <Input id="customer-name" name="name" defaultValue={defaults.name} maxLength={160} required />
        </Field>
        <Field label="Phone" htmlFor="customer-phone" error={errors.phone} hint="Optional">
          <Input id="customer-phone" name="phone" type="tel" defaultValue={defaults.phone ?? ""} maxLength={20} />
        </Field>
        <Field label="Email" htmlFor="customer-email" error={errors.email} hint="Optional">
          <Input id="customer-email" name="email" type="email" defaultValue={defaults.email ?? ""} maxLength={254} />
        </Field>
        <Field label="Address" htmlFor="customer-address" error={errors.address}>
          <Input id="customer-address" name="address" defaultValue={defaults.address ?? ""} maxLength={500} />
        </Field>
        <Field label="Notes" htmlFor="customer-notes" error={errors.notes} className="sm:col-span-2">
          <Textarea id="customer-notes" name="notes" defaultValue={defaults.notes ?? ""} rows={2} maxLength={1000} />
        </Field>
      </div>

      <Submit label={submitLabel} />
    </form>
  );
}

export function CustomerPaymentForm({
  action,
  outstanding,
}: {
  action: (prev: ActionResult, formData: FormData) => Promise<ActionResult>;
  outstanding: string;
}) {
  const [state, formAction] = useActionState(action, initial);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="space-y-4">
      {state.message ? <Alert tone={state.ok ? "success" : "danger"}>{state.message}</Alert> : null}
      <p className="text-sm text-mist-400">
        Outstanding balance: <span className="font-medium text-mist-100">{outstanding}</span>
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Amount (₹)" htmlFor="payment-amount" required error={errors.amount}>
          <Input id="payment-amount" name="amount" inputMode="decimal" placeholder="0.00" />
        </Field>
        <Field label="Method" htmlFor="payment-method" error={errors.method}>
          <Select id="payment-method" name="method" defaultValue="cash">
            <option value="cash">Cash</option>
            <option value="upi">UPI</option>
            <option value="card">Card</option>
            <option value="bank_transfer">Bank transfer</option>
            <option value="other">Other</option>
          </Select>
        </Field>
        <Field label="Reference" htmlFor="payment-reference" error={errors.reference} className="sm:col-span-2" hint="UPI reference, cheque number, etc. (optional)">
          <Input id="payment-reference" name="reference" maxLength={120} />
        </Field>
      </div>
      <Submit label="Record payment" />
    </form>
  );
}
