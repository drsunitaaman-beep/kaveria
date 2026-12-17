"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import type { ActionResult } from "@/lib/actions/types";

const initial: ActionResult = { ok: true, message: "" };

function Submit({ label, variant = "danger" }: { label: string; variant?: "danger" | "secondary" }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" variant={variant} disabled={pending}>
      {pending ? "Working..." : label}
    </Button>
  );
}

export function CancelSaleForm({
  action,
}: {
  action: (prev: ActionResult, formData: FormData) => Promise<ActionResult>;
}) {
  const [state, formAction] = useActionState(action, initial);

  return (
    <details className="rounded-xl border border-danger-500/25 bg-danger-500/5 p-4">
      <summary className="cursor-pointer list-none text-sm font-medium text-danger-400 [&::-webkit-details-marker]:hidden">
        Cancel this sale
      </summary>
      <p className="mt-2 text-xs text-mist-400">
        Items return to stock and unpaid dues are removed from the customer.
        Money already paid is not returned automatically - record a refund too.
      </p>
      {state.message ? (
        <Alert tone={state.ok ? "success" : "danger"} className="mt-3">
          {state.message}
        </Alert>
      ) : null}
      {!state.ok ? (
        <form action={formAction} className="mt-3 space-y-3">
          <Field label="Reason" htmlFor="cancel-reason" required error={state.fieldErrors?.reason}>
            <Textarea id="cancel-reason" name="reason" rows={2} maxLength={500} placeholder="e.g. Wrong item billed" />
          </Field>
          <Submit label="Cancel sale & restore stock" />
        </form>
      ) : null}
    </details>
  );
}

export function RefundSaleForm({
  action,
  maxRefundable,
}: {
  action: (prev: ActionResult, formData: FormData) => Promise<ActionResult>;
  maxRefundable: string;
}) {
  const [state, formAction] = useActionState(action, initial);

  return (
    <details className="rounded-xl border border-warning-500/25 bg-warning-500/5 p-4">
      <summary className="cursor-pointer list-none text-sm font-medium text-warning-400 [&::-webkit-details-marker]:hidden">
        Record a refund
      </summary>
      <p className="mt-2 text-xs text-mist-400">
        Refundable amount: <span className="font-medium text-mist-200">{maxRefundable}</span>. The
        refund is recorded here; returning the money to the customer happens outside the app.
      </p>
      {state.message ? (
        <Alert tone={state.ok ? "success" : "danger"} className="mt-3">
          {state.message}
        </Alert>
      ) : null}
      {!state.ok ? (
        <form action={formAction} className="mt-3 space-y-3">
          <Field label="Refund amount (₹)" htmlFor="refund-amount" required error={state.fieldErrors?.amount}>
            <Input id="refund-amount" name="amount" inputMode="decimal" placeholder="0.00" />
          </Field>
          <Field label="Reason" htmlFor="refund-reason" required error={state.fieldErrors?.reason}>
            <Textarea id="refund-reason" name="reason" rows={2} maxLength={500} placeholder="e.g. Damaged goods returned" />
          </Field>
          <label className="flex items-center gap-2 text-xs text-mist-300">
            <input type="checkbox" name="restock" className="size-3.5 accent-electric-500" />
            Restore items to stock (only allowed when refunding the full paid amount)
          </label>
          <Submit label="Record refund" variant="secondary" />
        </form>
      ) : null}
    </details>
  );
}
