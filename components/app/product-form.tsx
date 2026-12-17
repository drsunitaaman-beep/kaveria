"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
import type { ActionResult } from "@/lib/actions/types";

export interface ProductFormDefaults {
  id?: string;
  name?: string;
  sku?: string | null;
  barcode?: string | null;
  categoryName?: string | null;
  supplierId?: string | null;
  unit?: string;
  purchasePrice?: string;
  sellingPrice?: string;
  lowStockThreshold?: number;
  openingStock?: string;
  description?: string | null;
}

export interface SupplierOption {
  id: string;
  name: string;
}

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? "Saving..." : label}
    </Button>
  );
}

export function ProductForm({
  action,
  defaults = {},
  suppliers,
  categoryNames,
  submitLabel,
  isEdit = false,
}: {
  action: (prev: ActionResult, formData: FormData) => Promise<ActionResult>;
  defaults?: ProductFormDefaults;
  suppliers: SupplierOption[];
  categoryNames: string[];
  submitLabel: string;
  isEdit?: boolean;
}) {
  const [state, formAction] = useActionState(action, {
    ok: true,
    message: "",
  } satisfies ActionResult);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="space-y-5">
      {!state.ok && state.message ? <Alert tone="danger">{state.message}</Alert> : null}
      {state.ok && state.message ? <Alert tone="success">{state.message}</Alert> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Product name" htmlFor="product-name" required error={errors.name} className="sm:col-span-2">
          <Input
            id="product-name"
            name="name"
            defaultValue={defaults.name}
            placeholder="e.g. Basmati Rice 5kg"
            maxLength={200}
            required
          />
        </Field>

        <Field label="SKU" htmlFor="product-sku" error={errors.sku} hint="Your internal code, optional">
          <Input id="product-sku" name="sku" defaultValue={defaults.sku ?? ""} maxLength={64} placeholder="RICE-5K" />
        </Field>

        <Field label="Barcode" htmlFor="product-barcode" error={errors.barcode} hint="Scanner-ready, optional">
          <Input id="product-barcode" name="barcode" defaultValue={defaults.barcode ?? ""} maxLength={64} placeholder="8901234567890" />
        </Field>

        <Field label="Category" htmlFor="product-category" error={errors.categoryName} hint="Type a new name to create it">
          <Input
            id="product-category"
            name="categoryName"
            defaultValue={defaults.categoryName ?? ""}
            maxLength={80}
            list="category-options"
            placeholder="e.g. Grains"
          />
          <datalist id="category-options">
            {categoryNames.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </Field>

        <Field label="Supplier" htmlFor="product-supplier" error={errors.supplierId}>
          <Select id="product-supplier" name="supplierId" defaultValue={defaults.supplierId ?? ""}>
            <option value="">No supplier</option>
            {suppliers.map((supplier) => (
              <option key={supplier.id} value={supplier.id}>
                {supplier.name}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Unit" htmlFor="product-unit" required error={errors.unit}>
          <Input id="product-unit" name="unit" defaultValue={defaults.unit ?? "pcs"} maxLength={16} placeholder="pcs, kg, l" />
        </Field>

        <Field label="Low-stock threshold" htmlFor="product-threshold" error={errors.lowStockThreshold}>
          <Input
            id="product-threshold"
            name="lowStockThreshold"
            type="number"
            min="0"
            step="0.001"
            defaultValue={defaults.lowStockThreshold ?? 5}
          />
        </Field>

        <Field label="Purchase price (₹)" htmlFor="product-purchase" required error={errors.purchasePricePaise}>
          <Input
            id="product-purchase"
            name="purchasePricePaise"
            inputMode="decimal"
            defaultValue={defaults.purchasePrice ?? ""}
            placeholder="0.00"
            required
          />
        </Field>

        <Field label="Selling price (₹)" htmlFor="product-selling" required error={errors.sellingPricePaise}>
          <Input
            id="product-selling"
            name="sellingPricePaise"
            inputMode="decimal"
            defaultValue={defaults.sellingPrice ?? ""}
            placeholder="0.00"
            required
          />
        </Field>

        {!isEdit ? (
          <Field
            label="Opening stock"
            htmlFor="product-opening"
            error={errors.openingStock}
            hint="Recorded as an auditable opening movement"
          >
            <Input id="product-opening" name="openingStock" inputMode="decimal" defaultValue={defaults.openingStock ?? "0"} />
          </Field>
        ) : null}

        <Field label="Description" htmlFor="product-description" error={errors.description} className="sm:col-span-2">
          <Textarea id="product-description" name="description" defaultValue={defaults.description ?? ""} maxLength={2000} rows={3} />
        </Field>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton label={submitLabel} />
        <Link href={defaults.id ? `/inventory/${defaults.id}` : "/inventory"}>
          <Button variant="ghost">Cancel</Button>
        </Link>
      </div>
    </form>
  );
}
