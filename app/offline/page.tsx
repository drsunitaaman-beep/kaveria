import type { Metadata } from "next";
import Link from "next/link";
import { WifiOff } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";

export const metadata: Metadata = { title: "Offline" };

export default function OfflinePage() {
  return (
    <div className="surface-page flex min-h-dvh flex-col items-center justify-center gap-6 px-4 text-center">
      <div className="flex size-14 items-center justify-center rounded-2xl border border-warning-500/30 bg-warning-500/10 text-warning-400">
        <WifiOff className="size-6" aria-hidden="true" />
      </div>
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">You&apos;re offline</h1>
        <p className="mx-auto max-w-sm text-sm text-mist-400">
          This page needs a connection. Bills created while offline are kept in this device and
          synced automatically when the internet returns.
        </p>
      </div>
      <Link href="/dashboard" className={buttonStyles({ variant: "secondary" })}>
        Try the dashboard
      </Link>
    </div>
  );
}
