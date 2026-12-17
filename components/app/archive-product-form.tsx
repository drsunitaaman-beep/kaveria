"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Archive } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/actions/types";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="danger" size="sm" disabled={pending}>
      <Archive className="size-3.5" aria-hidden="true" />
      {pending ? "Archiving..." : "Confirm archive"}
    </Button>
  );
}

export function ArchiveProductForm({
  action,
}: {
  action: (prev: ActionResult, formData: FormData) => Promise<ActionResult>;
}) {
  const [state, formAction] = useActionState(action, { ok: true, message: "" } satisfies ActionResult);

  return (
    <details className="rounded-xl border border-danger-500/25 bg-danger-500/5 p-4">
      <summary className="cursor-pointer list-none text-sm font-medium text-danger-400 [&::-webkit-details-marker]:hidden">
        Archive this product
      </summary>
      <p className="mt-2 text-xs text-mist-400">
        Archived products disappear from billing and inventory lists but all
        past sales and stock history stay intact. You can find it under the
        Archived filter.
      </p>
      {!state.ok && state.message ? (
        <Alert tone="danger" className="mt-3">
          {state.message}
        </Alert>
      ) : null}
      <form action={formAction} className="mt-3">
        <Submit />
      </form>
    </details>
  );
}
