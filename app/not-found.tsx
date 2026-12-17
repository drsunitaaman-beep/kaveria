import Link from "next/link";
import type { Metadata } from "next";
import { Compass } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="surface-page flex min-h-dvh flex-col items-center justify-center gap-6 px-4 text-center">
      <div className="flex size-14 items-center justify-center rounded-2xl border border-ink-500 bg-ink-800 text-electric-300">
        <Compass className="size-6" aria-hidden="true" />
      </div>
      <div className="space-y-2">
        <p className="font-display text-xs uppercase tracking-[0.3em] text-mist-500">404</p>
        <h1 className="text-3xl font-semibold tracking-tight">This page does not exist</h1>
        <p className="mx-auto max-w-sm text-sm text-mist-400">
          The link may be outdated, or the page may have moved. Your data is safe.
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/" className={buttonStyles()}>
          Go to homepage
        </Link>
        <Link href="/dashboard" className={buttonStyles({ variant: "secondary" })}>
          Open dashboard
        </Link>
      </div>
    </div>
  );
}
