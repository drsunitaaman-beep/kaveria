"use client";

import { useActionState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
import type { ActionResult } from "@/lib/actions/types";

const initial: ActionResult = { ok: true, message: "" };

function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? "Saving..." : "Record expense"}
    </Button>
  );
}

export function ExpenseForm({
  action,
  categories,
}: {
  action: (prev: ActionResult, formData: FormData) => Promise<ActionResult>;
  categories: string[];
}) {
  const [state, formAction] = useActionState(action, initial);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="space-y-4">
      {state.message ? <Alert tone={state.ok ? "success" : "danger"}>{state.message}</Alert> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Category" htmlFor="expense-category" required error={errors.categoryName}>
          <Input id="expense-category" name="categoryName" list="expense-category-options" maxLength={80} placeholder="e.g. Rent" />
          <datalist id="expense-category-options">
            {categories.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </Field>
        <Field label="Amount (₹)" htmlFor="expense-amount" required error={errors.amount}>
          <Input id="expense-amount" name="amount" inputMode="decimal" placeholder="0.00" />
        </Field>
        <Field label="Method" htmlFor="expense-method" error={errors.method}>
          <Select id="expense-method" name="method" defaultValue="cash">
            <option value="cash">Cash</option>
            <option value="upi">UPI</option>
            <option value="card">Card</option>
            <option value="bank_transfer">Bank transfer</option>
            <option value="other">Other</option>
          </Select>
        </Field>
        <Field label="Reference" htmlFor="expense-reference" error={errors.reference}>
          <Input id="expense-reference" name="reference" maxLength={120} placeholder="Optional" />
        </Field>
        <Field label="Notes" htmlFor="expense-notes" error={errors.notes} className="sm:col-span-2">
          <Textarea id="expense-notes" name="notes" rows={2} maxLength={1000} />
        </Field>
      </div>
      <label className="flex items-center gap-2 text-sm text-mist-300">
        <input type="checkbox" name="isPaid" defaultChecked className="size-4 accent-electric-500" />
        Already paid
      </label>
      <Submit />
    </form>
  );
}

export function DeleteExpenseButton({ action }: { action: () => Promise<ActionResult> }) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await action();
          router.refresh();
        })
      }
      className="rounded-md p-1.5 text-mist-500 hover:bg-danger-500/10 hover:text-danger-400"
      aria-label="Delete expense"
    >
      <Trash2 className="size-3.5" aria-hidden="true" />
    </button>
  );
}
