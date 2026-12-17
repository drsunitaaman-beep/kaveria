"use client";

import { useActionState, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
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

export interface OrderCustomerOption {
  id: string;
  name: string;
}

export function CreateOrderForm({
  action,
  customers,
}: {
  action: (prev: ActionResult, formData: FormData) => Promise<ActionResult>;
  customers: OrderCustomerOption[];
}) {
  const [state, formAction] = useActionState(action, initial);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="space-y-4">
      {state.message ? <Alert tone={state.ok ? "success" : "danger"}>{state.message}</Alert> : null}

      <Field label="Existing customer" htmlFor="order-customer" error={errors.customerId}>
        <Select id="order-customer" name="customerId" defaultValue="">
          <option value="">Walk-in / new customer</option>
          {customers.map((customer) => (
            <option key={customer.id} value={customer.id}>
              {customer.name}
            </option>
          ))}
        </Select>
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Customer name" htmlFor="order-name" error={errors.customerName} hint="For walk-ins">
          <Input id="order-name" name="customerName" maxLength={160} />
        </Field>
        <Field label="Phone" htmlFor="order-phone" error={errors.customerPhone}>
          <Input id="order-phone" name="customerPhone" type="tel" maxLength={20} />
        </Field>
        <Field label="Order type" htmlFor="order-type" error={errors.type}>
          <Select id="order-type" name="type" defaultValue="pickup">
            <option value="pickup">Pickup</option>
            <option value="delivery">Delivery</option>
          </Select>
        </Field>
        <Field label="Delivery address" htmlFor="order-address" error={errors.deliveryAddress} hint="Delivery orders only">
          <Input id="order-address" name="deliveryAddress" maxLength={500} />
        </Field>
      </div>

      <Field label="Notes" htmlFor="order-notes" error={errors.notes}>
        <Textarea id="order-notes" name="notes" rows={2} maxLength={1000} placeholder="Anything the team should know" />
      </Field>

      <Submit label="Create order" />
    </form>
  );
}

export function AddOrderItemForm({
  action,
  products,
  disabled,
}: {
  action: (prev: ActionResult, formData: FormData) => Promise<ActionResult>;
  products: { id: string; name: string; price: string }[];
  disabled: boolean;
}) {
  const [state, formAction] = useActionState(action, initial);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="space-y-3">
      {state.message ? <Alert tone={state.ok ? "success" : "danger"}>{state.message}</Alert> : null}
      <div className="grid gap-3 sm:grid-cols-[1fr_120px_auto] sm:items-end">
        <Field label="Product" htmlFor="item-product" error={errors.productId}>
          <Select id="item-product" name="productId" disabled={disabled} defaultValue="">
            <option value="" disabled>
              Choose a product
            </option>
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name} · {product.price}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Quantity" htmlFor="item-quantity" error={errors.quantity}>
          <Input id="item-quantity" name="quantity" inputMode="decimal" defaultValue="1" disabled={disabled} />
        </Field>
        <Button type="submit" variant="secondary" disabled={disabled}>
          Add item
        </Button>
      </div>
    </form>
  );
}

export function OrderStatusForm({
  action,
  current,
}: {
  action: (prev: ActionResult, formData: FormData) => Promise<ActionResult>;
  current: string;
}) {
  const [state, formAction] = useActionState(action, initial);

  return (
    <form action={formAction} className="space-y-3">
      {state.message ? <Alert tone={state.ok ? "success" : "danger"}>{state.message}</Alert> : null}
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Order status" htmlFor="order-status">
          <Select id="order-status" name="status" defaultValue={current} className="w-44">
            <option value="pending">Pending</option>
            <option value="preparing">Preparing</option>
            <option value="ready">Ready</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </Select>
        </Field>
        <Submit label="Update status" />
      </div>
    </form>
  );
}

export function RemoveOrderItemButton({
  action,
}: {
  action: () => Promise<ActionResult>;
}) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const router = useRouter();

  return (
    <span className="inline-flex items-center gap-1">
      {message ? <span className="text-xs text-danger-400">{message}</span> : null}
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await action();
            if (!result.ok) setMessage(result.message);
            router.refresh();
          })
        }
        className="rounded-md p-1.5 text-mist-500 hover:bg-danger-500/10 hover:text-danger-400"
        aria-label="Remove item"
      >
        <Trash2 className="size-3.5" aria-hidden="true" />
      </button>
    </span>
  );
}
