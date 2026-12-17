"use client";

import { useActionState, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import { PackageCheck } from "lucide-react";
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

export function SupplierForm({
  action,
}: {
  action: (prev: ActionResult, formData: FormData) => Promise<ActionResult>;
}) {
  const [state, formAction] = useActionState(action, initial);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="space-y-4">
      {state.message ? <Alert tone={state.ok ? "success" : "danger"}>{state.message}</Alert> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Supplier name" htmlFor="supplier-name" required error={errors.name}>
          <Input id="supplier-name" name="name" maxLength={160} required />
        </Field>
        <Field label="Contact person" htmlFor="supplier-contact" error={errors.contactName}>
          <Input id="supplier-contact" name="contactName" maxLength={120} />
        </Field>
        <Field label="Phone" htmlFor="supplier-phone" error={errors.phone}>
          <Input id="supplier-phone" name="phone" type="tel" maxLength={20} />
        </Field>
        <Field label="Email" htmlFor="supplier-email" error={errors.email}>
          <Input id="supplier-email" name="email" type="email" maxLength={254} />
        </Field>
        <Field label="Address" htmlFor="supplier-address" error={errors.address} className="sm:col-span-2">
          <Input id="supplier-address" name="address" maxLength={500} />
        </Field>
        <Field label="Notes" htmlFor="supplier-notes" error={errors.notes} className="sm:col-span-2">
          <Textarea id="supplier-notes" name="notes" rows={2} maxLength={1000} />
        </Field>
      </div>
      <Submit label="Add supplier" />
    </form>
  );
}

export function SupplierPaymentForm({
  action,
  balance,
}: {
  action: (prev: ActionResult, formData: FormData) => Promise<ActionResult>;
  balance: string;
}) {
  const [state, formAction] = useActionState(action, initial);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="space-y-4">
      {state.message ? <Alert tone={state.ok ? "success" : "danger"}>{state.message}</Alert> : null}
      <p className="text-sm text-mist-400">
        Pending balance: <span className="font-medium text-mist-100">{balance}</span>
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Amount (₹)" htmlFor="supplier-payment-amount" required error={errors.amount}>
          <Input id="supplier-payment-amount" name="amount" inputMode="decimal" placeholder="0.00" />
        </Field>
        <Field label="Method" htmlFor="supplier-payment-method" error={errors.method}>
          <Select id="supplier-payment-method" name="method" defaultValue="cash">
            <option value="cash">Cash</option>
            <option value="upi">UPI</option>
            <option value="card">Card</option>
            <option value="bank_transfer">Bank transfer</option>
            <option value="other">Other</option>
          </Select>
        </Field>
        <Field label="Reference" htmlFor="supplier-payment-reference" error={errors.reference} className="sm:col-span-2">
          <Input id="supplier-payment-reference" name="reference" maxLength={120} placeholder="Optional" />
        </Field>
      </div>
      <Submit label="Record payment" />
    </form>
  );
}

export interface PurchaseProductOption {
  id: string;
  name: string;
  cost: string;
}

export function PurchaseForm({
  action,
  products,
}: {
  action: (prev: ActionResult, formData: FormData) => Promise<ActionResult>;
  products: PurchaseProductOption[];
}) {
  const [state, formAction] = useActionState(action, initial);

  return (
    <form action={formAction} className="space-y-4">
      {state.message ? <Alert tone={state.ok ? "success" : "danger"}>{state.message}</Alert> : null}
      <p className="text-xs text-mist-500">
        Leave rows empty if unused. The purchase is saved as a draft and only changes stock when received.
      </p>
      {[0, 1, 2].map((index) => (
        <fieldset key={index} className="grid gap-2 rounded-xl border border-ink-600 p-3 sm:grid-cols-[1fr_90px_110px]">
          <legend className="px-1 text-xs text-mist-500">Line {index + 1}</legend>
          <label className="sr-only" htmlFor={`purchase-product-${index}`}>Product</label>
          <Select id={`purchase-product-${index}`} name="productId" defaultValue="">
            <option value="">No product</option>
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name}
              </option>
            ))}
          </Select>
          <Input name="quantity" inputMode="decimal" placeholder="Qty" aria-label={`Line ${index + 1} quantity`} />
          <Input name="unitCost" inputMode="decimal" placeholder="Cost ₹" aria-label={`Line ${index + 1} unit cost`} />
        </fieldset>
      ))}
      <Field label="Notes" htmlFor="purchase-notes">
        <Input id="purchase-notes" name="notes" maxLength={1000} placeholder="Optional" />
      </Field>
      <Submit label="Save purchase draft" />
    </form>
  );
}

export function ReceivePurchaseButton({
  action,
}: {
  action: () => Promise<ActionResult>;
}) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<ActionResult | null>(null);
  const router = useRouter();

  return (
    <span className="inline-flex items-center gap-2">
      {message && !message.ok ? <span className="text-xs text-danger-400">{message.message}</span> : null}
      <Button
        variant="secondary"
        size="sm"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await action();
            setMessage(result);
            router.refresh();
          })
        }
      >
        <PackageCheck className="size-3.5" aria-hidden="true" />
        {pending ? "Receiving..." : "Receive stock"}
      </Button>
    </span>
  );
}
