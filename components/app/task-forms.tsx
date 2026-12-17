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

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? "Saving..." : label}
    </Button>
  );
}

export function TaskForm({
  action,
  members,
}: {
  action: (prev: ActionResult, formData: FormData) => Promise<ActionResult>;
  members: { id: string; name: string }[];
}) {
  const [state, formAction] = useActionState(action, initial);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="space-y-4">
      {state.message ? <Alert tone={state.ok ? "success" : "danger"}>{state.message}</Alert> : null}
      <Field label="Title" htmlFor="task-title" required error={errors.title}>
        <Input id="task-title" name="title" maxLength={200} placeholder="e.g. Call the rice supplier" />
      </Field>
      <Field label="Description" htmlFor="task-description" error={errors.description}>
        <Textarea id="task-description" name="description" rows={2} maxLength={2000} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Assign to" htmlFor="task-assignee" error={errors.assignedTo}>
          <Select id="task-assignee" name="assignedTo" defaultValue="">
            <option value="">Anyone</option>
            {members.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Priority" htmlFor="task-priority" error={errors.priority}>
          <Select id="task-priority" name="priority" defaultValue="medium">
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </Select>
        </Field>
        <Field label="Due date" htmlFor="task-due" error={errors.dueDate}>
          <Input id="task-due" name="dueDate" type="date" />
        </Field>
      </div>
      <Submit label="Create task" />
    </form>
  );
}

export function TaskStatusForm({
  action,
  current,
  disabled,
}: {
  action: (prev: ActionResult, formData: FormData) => Promise<ActionResult>;
  current: string;
  disabled: boolean;
}) {
  const [state, formAction] = useActionState(action, initial);

  return (
    <form action={formAction} className="flex items-center gap-1.5">
      <Select name="status" defaultValue={current} disabled={disabled} className="h-8 w-32 text-xs" aria-label="Task status">
        <option value="open">Open</option>
        <option value="in_progress">In progress</option>
        <option value="done">Done</option>
        <option value="cancelled">Cancelled</option>
      </Select>
      <Button type="submit" size="sm" variant="ghost" disabled={disabled}>
        Save
      </Button>
      {!state.ok ? <span className="text-xs text-danger-400">{state.message}</span> : null}
    </form>
  );
}

export function DeleteTaskButton({ action }: { action: () => Promise<ActionResult> }) {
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
      aria-label="Delete task"
    >
      <Trash2 className="size-3.5" aria-hidden="true" />
    </button>
  );
}
