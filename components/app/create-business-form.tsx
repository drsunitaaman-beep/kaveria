"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { createBusinessAction, type CreateBusinessState } from "@/lib/actions/business";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

const initialState: CreateBusinessState = { status: "idle", message: "" };

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="w-full">
      {pending ? "Creating workspace..." : "Create business workspace"}
    </Button>
  );
}

export function CreateBusinessForm({ defaultName = "" }: { defaultName?: string }) {
  const [state, formAction] = useActionState(createBusinessAction, initialState);

  return (
    <form action={formAction} className="space-y-4">
      {state.status === "error" ? <Alert tone="danger">{state.message}</Alert> : null}
      <Field
        label="Business name"
        htmlFor="business-name"
        required
        error={state.fieldErrors?.name}
        hint="This appears on your dashboard and invoices. You can change it later."
      >
        <Input
          id="business-name"
          name="name"
          placeholder="e.g. Sharma General Store"
          defaultValue={defaultName}
          maxLength={160}
          required
          autoFocus
        />
      </Field>
      <SubmitButton />
    </form>
  );
}
