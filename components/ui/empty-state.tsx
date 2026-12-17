import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-[var(--radius-card)] border border-dashed border-ink-500 bg-ink-900/60 px-6 py-12 text-center",
        className,
      )}
    >
      {icon ? (
        <div className="flex size-11 items-center justify-center rounded-full border border-ink-500 bg-ink-800 text-mist-400 [&_svg]:size-5">
          {icon}
        </div>
      ) : null}
      <div className="space-y-1">
        <p className="font-display text-sm font-semibold text-mist-100">{title}</p>
        {description ? (
          <p className="mx-auto max-w-sm text-sm text-mist-400">{description}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}
