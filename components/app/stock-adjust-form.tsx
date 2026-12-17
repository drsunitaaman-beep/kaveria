"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
import type { ActionResult } from "@/lib/actions/types";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="secondary" disabled={pending}>
      {pending ? "Recording..." : "Record stock change"}
    </Button>
  );
}

export function StockAdjustForm({
  action,
  productId,
}: {
  action: (prev: ActionResult, formData: FormData) => Promise<ActionResult>;
  productId: string;
}) {
  const [state, formAction] = useActionState(action, { ok: true, message: "" } satisfies ActionResult);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="productId" value={productId} />

      {!state.ok && state.message ? <Alert tone="danger">{state.message}</Alert> : null}
      {state.ok && state.message ? <Alert tone="success">{state.message}</Alert> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Quantity change"
          htmlFor="adjust-delta"
          required
          error={errors.delta}
          hint="Positive adds stock, negative removes (e.g. -2 for damaged)"
        >
          <Input id="adjust-delta" name="delta" inputMode="decimal" placeholder="e.g. 10 or -2" />
        </Field>

        <Field label="Type" htmlFor="adjust-type" error={errors.type}>
          <Select id="adjust-type" name="type" defaultValue="adjustment">
            <option value="adjustment">Adjustment</option>
            <option value="damage">Damaged / lost</option>
            <option value="opening">Opening correction</option>
          </Select>
        </Field>

        <Field label="Reason" htmlFor="adjust-reason" required error={errors.reason} className="sm:col-span-2">
          <Input id="adjust-reason" name="reason" placeholder="e.g. New delivery counted" maxLength={200} />
        </Field>

        <Field label="Notes" htmlFor="adjust-notes" error={errors.notes} className="sm:col-span-2">
          <Textarea id="adjust-notes" name="notes" rows={2} maxLength={500} placeholder="Optional details" />
        </Field>
      </div>

      <SubmitButton />
    </form>
  );
}
