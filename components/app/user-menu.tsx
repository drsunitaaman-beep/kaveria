import Link from "next/link";
import { Settings, ShieldCheck, UserRound } from "lucide-react";
import { SignOutButton } from "@/components/app/sign-out-button";

export function UserMenu({ email }: { email: string }) {
  const initial = (email[0] ?? "?").toUpperCase();

  return (
    <details className="relative">
      <summary
        className="flex size-9 cursor-pointer list-none items-center justify-center rounded-full border border-ink-500 bg-ink-800 text-sm font-semibold text-mist-200 transition-colors hover:border-electric-500/40 [&::-webkit-details-marker]:hidden"
        aria-label="Account menu"
      >
        {initial}
      </summary>
      <div className="absolute right-0 top-11 z-50 w-64 rounded-xl border border-ink-600 bg-ink-850 p-1.5 shadow-2xl">
        <div className="border-b border-ink-600 px-2.5 pb-2 pt-1.5">
          <p className="text-[10px] uppercase tracking-widest text-mist-500">Signed in as</p>
          <p className="truncate text-sm font-medium text-mist-100">{email}</p>
        </div>
        <Link href="/settings" className="mt-1 flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-mist-300 hover:bg-ink-700 hover:text-mist-100">
          <UserRound className="size-4" aria-hidden="true" /> Account settings
        </Link>
        <Link href="/settings/business" className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-mist-300 hover:bg-ink-700 hover:text-mist-100">
          <Settings className="size-4" aria-hidden="true" /> Business settings
        </Link>
        <Link href="/settings/security" className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-mist-300 hover:bg-ink-700 hover:text-mist-100">
          <ShieldCheck className="size-4" aria-hidden="true" /> Security
        </Link>
        <div className="divider-gradient my-1" />
        <SignOutButton />
      </div>
    </details>
  );
}
