"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log a safe reference only - never user data or secrets.
    console.error("[app] unexpected error", error.digest ?? "");
  }, [error]);

  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-5 py-20 text-center">
      <div className="flex size-14 items-center justify-center rounded-2xl border border-danger-500/30 bg-danger-500/10 text-danger-400">
        <AlertTriangle className="size-6" aria-hidden="true" />
      </div>
      <div className="space-y-2">
        <h1 className="font-display text-2xl font-semibold tracking-tight">Something went wrong</h1>
        <p className="text-sm text-mist-400">
          Nothing was changed without your action. Try again - if it keeps happening, sign in
          again or contact support.
        </p>
        {error.digest ? (
          <p className="text-xs text-mist-500">
            Reference: <code className="rounded bg-ink-800 px-1.5 py-0.5">{error.digest}</code>
          </p>
        ) : null}
      </div>
      <Button onClick={reset}>
        <RotateCcw className="size-4" aria-hidden="true" />
        Try again
      </Button>
    </div>
  );
}
