"use client";

import { useTransition } from "react";
import { LogOut } from "lucide-react";
import { signOut } from "@/lib/actions/auth";
import { clearQueuedSales } from "@/lib/offline/queue";

/**
 * Signs out AND clears the local offline queue first, so a shared counter
 * device does not keep another user's unsynced bills in the browser.
 */
export function SignOutButton() {
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await clearQueuedSales();
          await signOut();
        })
      }
      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-mist-300 hover:bg-danger-500/10 hover:text-danger-400"
    >
      <LogOut className="size-4" aria-hidden="true" />
      {pending ? "Signing out..." : "Sign out"}
    </button>
  );
}
