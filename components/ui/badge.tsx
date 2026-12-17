import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type BadgeTone =
  | "neutral"
  | "brand"
  | "cyan"
  | "success"
  | "warning"
  | "danger";

const tones: Record<BadgeTone, string> = {
  neutral: "border-ink-500 bg-ink-700 text-mist-300",
  brand: "border-electric-500/30 bg-electric-500/12 text-electric-300",
  cyan: "border-cyan-500/30 bg-cyan-500/10 text-cyan-300",
  success: "border-success-500/30 bg-success-500/10 text-success-400",
  warning: "border-warning-500/30 bg-warning-500/10 text-warning-400",
  danger: "border-danger-500/30 bg-danger-500/10 text-danger-400",
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

export function Badge({ tone = "neutral", className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
