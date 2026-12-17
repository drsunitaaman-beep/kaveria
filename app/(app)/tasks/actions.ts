"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { actionContext } from "@/lib/auth";
import { fieldErrors, friendlyDbError } from "@/lib/validation/errors";
import { optionalText } from "@/lib/validation/common";
import type { ActionResult } from "@/lib/actions/types";

const TASK_STATUSES = ["open", "in_progress", "done", "cancelled"] as const;

const createTaskSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  description: optionalText(2000),
  assignedTo: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value ? value : null)),
  priority: z.enum(["low", "medium", "high"]).default("medium"),
  dueDate: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value ? value : null)),
});

export async function createTaskAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const guard = await actionContext("tasks:manage");
  if (!guard.ok) return { ok: false, message: guard.message };

  const parsed = createTaskSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, message: "Please fix the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  }
  if (parsed.data.dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(parsed.data.dueDate)) {
    return { ok: false, message: "Enter a valid due date.", fieldErrors: { dueDate: "Invalid date" } };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("tasks").insert({
    business_id: guard.context.business.id,
    title: parsed.data.title,
    description: parsed.data.description,
    assigned_to: parsed.data.assignedTo,
    priority: parsed.data.priority,
    due_date: parsed.data.dueDate,
    created_by: guard.context.user.id,
  });

  if (error) return { ok: false, message: friendlyDbError(error) };

  revalidatePath("/tasks");
  return { ok: true, message: "Task created." };
}

export async function updateTaskStatusAction(
  taskId: string,
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const guard = await actionContext("tasks:view");
  if (!guard.ok) return { ok: false, message: guard.message };

  const parsed = z.enum(TASK_STATUSES).safeParse(formData.get("status"));
  if (!parsed.success) return { ok: false, message: "Choose a valid status." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("tasks")
    .update({
      status: parsed.data,
      completed_at: parsed.data === "done" ? new Date().toISOString() : null,
    })
    .eq("id", taskId)
    .eq("business_id", guard.context.business.id);

  if (error) return { ok: false, message: friendlyDbError(error) };

  revalidatePath("/tasks");
  return { ok: true, message: "Task updated." };
}

export async function deleteTaskAction(taskId: string): Promise<ActionResult> {
  const guard = await actionContext("tasks:manage");
  if (!guard.ok) return { ok: false, message: guard.message };

  const supabase = await createClient();
  const { error } = await supabase
    .from("tasks")
    .delete()
    .eq("id", taskId)
    .eq("business_id", guard.context.business.id);
  if (error) return { ok: false, message: friendlyDbError(error) };

  revalidatePath("/tasks");
  return { ok: true, message: "Task deleted." };
}
