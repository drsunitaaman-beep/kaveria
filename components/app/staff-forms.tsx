"use client";

import { useActionState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import { UserMinus } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import type { ActionResult } from "@/lib/actions/types";

const initial: ActionResult = { ok: true, message: "" };

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" disabled={pending}>
      {pending ? "Working..." : label}
    </Button>
  );
}

export function InviteStaffForm({
  action,
}: {
  action: (prev: ActionResult, formData: FormData) => Promise<ActionResult>;
}) {
  const [state, formAction] = useActionState(action, initial);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="space-y-4">
      {state.message ? (
        <Alert tone={state.ok ? "success" : "danger"}>
          <span className="break-all">{state.message}</span>
        </Alert>
      ) : null}
      <Field label="Email" htmlFor="invite-email" required error={errors.email}>
        <Input id="invite-email" name="email" type="email" maxLength={254} placeholder="teammate@example.com" />
      </Field>
      <Field label="Role" htmlFor="invite-role" error={errors.role}>
        <Select id="invite-role" name="role" defaultValue="cashier">
          <option value="manager">Manager</option>
          <option value="cashier">Cashier</option>
          <option value="staff">Staff</option>
        </Select>
      </Field>
      <Submit label="Send invitation" />
    </form>
  );
}

export function RoleForm({
  action,
  memberId,
  currentRole,
  disabled,
}: {
  action: (prev: ActionResult, formData: FormData) => Promise<ActionResult>;
  memberId: string;
  currentRole: string;
  disabled: boolean;
}) {
  const [state, formAction] = useActionState(action, initial);

  return (
    <form action={formAction} className="flex items-center gap-1.5">
      <input type="hidden" name="memberId" value={memberId} />
      <Select name="role" defaultValue={currentRole} disabled={disabled} className="h-8 w-28 text-xs" aria-label="Member role">
        <option value="owner">Owner</option>
        <option value="manager">Manager</option>
        <option value="cashier">Cashier</option>
        <option value="staff">Staff</option>
      </Select>
      <Button type="submit" size="sm" variant="ghost" disabled={disabled}>
        Save
      </Button>
      {state.message && !state.ok ? <span className="text-xs text-danger-400">{state.message}</span> : null}
    </form>
  );
}

export function RemoveMemberButton({ action }: { action: () => Promise<ActionResult> }) {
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
      aria-label="Remove member"
    >
      <UserMinus className="size-3.5" aria-hidden="true" />
    </button>
  );
}

export function AcceptInvitationButton({
  action,
  token,
}: {
  action: (prev: ActionResult, formData: FormData) => Promise<ActionResult>;
  token: string;
}) {
  const [state, formAction] = useActionState(action, initial);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      {state.message ? <Alert tone={state.ok ? "success" : "danger"}>{state.message}</Alert> : null}
      <Submit label="Accept invitation" />
    </form>
  );
}
