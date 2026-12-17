import type { HTMLAttributes, ReactNode } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type AlertTone = "info" | "success" | "warning" | "danger" | "security";

const styles: Record<AlertTone, { box: string; icon: string; Icon: typeof Info }> = {
  info: {
    box: "border-electric-500/30 bg-electric-500/8 text-mist-200",
    icon: "text-electric-400",
    Icon: Info,
  },
  success: {
    box: "border-success-500/30 bg-success-500/8 text-mist-200",
    icon: "text-success-400",
    Icon: CheckCircle2,
  },
  warning: {
    box: "border-warning-500/30 bg-warning-500/8 text-mist-200",
    icon: "text-warning-400",
    Icon: AlertTriangle,
  },
  danger: {
    box: "border-danger-500/30 bg-danger-500/8 text-mist-200",
    icon: "text-danger-400",
    Icon: XCircle,
  },
  security: {
    box: "border-danger-500/40 bg-danger-500/10 text-mist-200",
    icon: "text-danger-400",
    Icon: ShieldAlert,
  },
};

export interface AlertProps extends HTMLAttributes<HTMLDivElement> {
  tone?: AlertTone;
  title?: string;
  children?: ReactNode;
}

export function Alert({
  tone = "info",
  title,
  className,
  children,
  ...props
}: AlertProps) {
  const { box, icon, Icon } = styles[tone];
  return (
    <div
      role={tone === "danger" || tone === "security" ? "alert" : "status"}
      className={cn("flex gap-3 rounded-xl border p-4 text-sm", box, className)}
      {...props}
    >
      <Icon className={cn("mt-0.5 size-4 shrink-0", icon)} aria-hidden="true" />
      <div className="min-w-0 space-y-1">
        {title ? <p className="font-medium text-mist-100">{title}</p> : null}
        {children ? <div className="text-mist-300">{children}</div> : null}
      </div>
    </div>
  );
}
