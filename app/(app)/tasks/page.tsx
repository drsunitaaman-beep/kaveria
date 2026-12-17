import type { Metadata } from "next";
import { ListTodo } from "lucide-react";
import { requireBusiness } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { can } from "@/lib/permissions";
import { formatDate } from "@/lib/utils";
import { createTaskAction, deleteTaskAction, updateTaskStatusAction } from "@/app/(app)/tasks/actions";
import { PageHeader } from "@/components/app/page-header";
import { DeleteTaskButton, TaskForm, TaskStatusForm } from "@/components/app/task-forms";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "Tasks" };

const STATUS_TONE: Record<string, BadgeTone> = {
  open: "warning",
  in_progress: "brand",
  done: "success",
  cancelled: "neutral",
};

const PRIORITY_TONE: Record<string, BadgeTone> = {
  low: "neutral",
  medium: "cyan",
  high: "danger",
};

export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status = "open" } = await searchParams;
  const context = await requireBusiness({ permission: "tasks:view" });
  const supabase = await createClient();
  const canManage = can(context.membership.role, "tasks:manage");

  let query = supabase
    .from("tasks")
    .select("id, title, description, status, priority, due_date, assigned_to, created_at, profiles(full_name)")
    .eq("business_id", context.business.id)
    .order("created_at", { ascending: false })
    .limit(100);

  if (status === "open") query = query.in("status", ["open", "in_progress"]);
  else if (["open", "in_progress", "done", "cancelled"].includes(status)) query = query.eq("status", status);

  const [{ data: tasks }, { data: members }] = await Promise.all([
    query,
    supabase
      .from("business_members")
      .select("user_id, profiles(full_name)")
      .eq("business_id", context.business.id)
      .eq("status", "active"),
  ]);

  const memberOptions = ((members ?? []) as unknown as Array<{ user_id: string; profiles: { full_name: string | null } | null }>).map(
    (member) => ({ id: member.user_id, name: member.profiles?.full_name || "Team member" }),
  );
  const memberNames = new Map(memberOptions.map((member) => [member.id, member.name]));

  const rows = (tasks ?? []) as unknown as Array<{
    id: string;
    title: string;
    description: string | null;
    status: string;
    priority: string;
    due_date: string | null;
    assigned_to: string | null;
    created_at: string;
    profiles: { full_name: string | null } | null;
  }>;

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title="Tasks" description="Assign work, track progress, keep the team aligned." />

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <section aria-label="Task list" className="space-y-4">
          <form method="get" className="flex items-center gap-2">
            <select
              name="status"
              defaultValue={status}
              aria-label="Filter tasks"
              className="h-10 rounded-[var(--radius-control)] border border-ink-500 bg-ink-900 px-3 text-sm text-mist-100"
            >
              <option value="open">Open tasks</option>
              <option value="done">Done</option>
              <option value="cancelled">Cancelled</option>
              <option value="all">All</option>
            </select>
            <button
              type="submit"
              className="h-10 rounded-[var(--radius-control)] border border-ink-500 px-4 text-sm text-mist-200 hover:bg-ink-800"
            >
              Apply
            </button>
          </form>

          {rows.length === 0 ? (
            <EmptyState
              icon={<ListTodo />}
              title="No tasks here"
              description="Create a task and assign it to a team member."
            />
          ) : (
            <ul className="space-y-2.5">
              {rows.map((task) => {
                const isMine = task.assigned_to === context.user.id;
                const canUpdate = canManage || isMine;
                return (
                  <li key={task.id} className="rounded-[var(--radius-card)] border border-ink-600 bg-ink-850/70 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-medium text-mist-100">{task.title}</p>
                        {task.description ? (
                          <p className="mt-0.5 line-clamp-2 text-sm text-mist-400">{task.description}</p>
                        ) : null}
                        <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-mist-500">
                          <Badge tone={STATUS_TONE[task.status] ?? "neutral"}>{task.status.replaceAll("_", " ")}</Badge>
                          <Badge tone={PRIORITY_TONE[task.priority] ?? "neutral"}>{task.priority}</Badge>
                          {task.assigned_to ? (
                            <span>Assigned to {memberNames.get(task.assigned_to) ?? task.profiles?.full_name ?? "member"}</span>
                          ) : (
                            <span>Unassigned</span>
                          )}
                          {task.due_date ? <span>· due {formatDate(task.due_date)}</span> : null}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <TaskStatusForm
                          action={updateTaskStatusAction.bind(null, task.id)}
                          current={task.status}
                          disabled={!canUpdate}
                        />
                        {canManage ? (
                          <DeleteTaskButton action={deleteTaskAction.bind(null, task.id)} />
                        ) : null}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section aria-labelledby="new-task" className="rounded-[var(--radius-card)] border border-ink-600 bg-ink-850/70 p-5">
          <h2 id="new-task" className="mb-1 font-display text-sm font-semibold text-mist-100">New task</h2>
          <p className="mb-4 text-xs text-mist-500">Staff can update their own assigned tasks.</p>
          {canManage ? (
            <TaskForm action={createTaskAction} members={memberOptions} />
          ) : (
            <p className="text-sm text-mist-400">
              Your role can view and update assigned tasks, but not create new ones.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
