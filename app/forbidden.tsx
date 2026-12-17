import Link from "next/link";
import type { Metadata } from "next";
import { ShieldX } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";

export const metadata: Metadata = { title: "Permission denied" };

export default function Forbidden() {
  return (
    <div className="surface-page flex min-h-dvh flex-col items-center justify-center gap-6 px-4 text-center">
      <div className="flex size-14 items-center justify-center rounded-2xl border border-danger-500/30 bg-danger-500/10 text-danger-400">
        <ShieldX className="size-6" aria-hidden="true" />
      </div>
      <div className="space-y-2">
        <p className="font-display text-xs uppercase tracking-[0.3em] text-mist-500">403</p>
        <h1 className="text-3xl font-semibold tracking-tight">You don&apos;t have permission for this</h1>
        <p className="mx-auto max-w-sm text-sm text-mist-400">
          Your role in this business doesn&apos;t include this action. Ask the owner if you
          think you should have access - nothing was changed.
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/dashboard" className={buttonStyles()}>
          Back to dashboard
        </Link>
        <Link href="/" className={buttonStyles({ variant: "secondary" })}>
          Homepage
        </Link>
      </div>
    </div>
  );
}
