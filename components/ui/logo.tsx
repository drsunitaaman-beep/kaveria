import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={cn("size-8", className)}
    >
      <defs>
        <linearGradient id="kaveria-mark" x1="4" y1="2" x2="28" y2="30" gradientUnits="userSpaceOnUse">
          <stop stopColor="#5F8CFF" />
          <stop offset="1" stopColor="#3FE3F5" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="30" height="30" rx="9" stroke="url(#kaveria-mark)" strokeWidth="1.5" />
      <path
        d="M11 8v16M11 16l8.5-8M11 16l9 8"
        stroke="url(#kaveria-mark)"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="23.5" cy="9" r="1.6" fill="#3FE3F5" />
    </svg>
  );
}

export function Logo({
  className,
  href = "/",
  compact = false,
}: {
  className?: string;
  href?: string;
  compact?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2.5 rounded-lg text-mist-100 transition-opacity hover:opacity-90",
        className,
      )}
      aria-label="KAVERIA home"
    >
      <LogoMark />
      {!compact ? (
        <span className="font-display text-lg font-semibold tracking-[0.14em]">
          KAVERIA
        </span>
      ) : null}
    </Link>
  );
}
