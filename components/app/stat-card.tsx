import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface StatCardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  href?: string;
  hint?: string;
  tone?: "default" | "warning" | "success" | "brand";
  className?: string;
}

const toneStyles = {
  default: "text-mist-100",
  warning: "text-warning-400",
  success: "text-success-400",
  brand: "text-electric-300",
} as const;

export function StatCard({
  label,
  value,
  icon: Icon,
  href,
  hint,
  tone = "default",
  className,
}: StatCardProps) {
  const body = (
    <div
      className={cn(
        "group flex h-full flex-col justify-between gap-4 rounded-[var(--radius-card)] border border-ink-600 bg-ink-850/70 p-5 transition-colors",
        href ? "hover:border-electric-500/40 hover:bg-ink-800" : "",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium uppercase tracking-wider text-mist-500">{label}</p>
        <Icon className="size-4 text-mist-500 transition-colors group-hover:text-electric-400" aria-hidden="true" />
      </div>
      <div>
        <p className={cn("font-display text-2xl font-semibold tracking-tight", toneStyles[tone])}>
          {value}
        </p>
        {hint ? <p className="mt-0.5 text-xs text-mist-500">{hint}</p> : null}
      </div>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block h-full rounded-[var(--radius-card)]">
        {body}
      </Link>
    );
  }
  return body;
}
