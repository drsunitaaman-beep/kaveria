"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Building2, ChevronsUpDown } from "lucide-react";
import { switchBusinessAction } from "@/lib/actions/business";

export interface BusinessOption {
  id: string;
  name: string;
  role: string;
}

export function BusinessSwitcher({
  businesses,
  currentId,
}: {
  businesses: BusinessOption[];
  currentId: string | null;
}) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const current = businesses.find((business) => business.id === currentId) ?? businesses[0];

  if (businesses.length <= 1) {
    return (
      <div className="flex items-center gap-2 text-sm text-mist-200">
        <Building2 className="size-4 text-mist-500" aria-hidden="true" />
        <span className="max-w-40 truncate font-medium">{current?.name ?? "Your business"}</span>
      </div>
    );
  }

  return (
    <details className="relative">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg border border-ink-500 px-2.5 py-1.5 text-sm text-mist-200 transition-colors hover:bg-ink-800 [&::-webkit-details-marker]:hidden">
        <Building2 className="size-4 text-mist-500" aria-hidden="true" />
        <span className="max-w-36 truncate font-medium">{current?.name}</span>
        <ChevronsUpDown className="size-3.5 text-mist-500" aria-hidden="true" />
      </summary>
      <div className="absolute left-0 top-10 z-50 w-64 rounded-xl border border-ink-600 bg-ink-850 p-1.5 shadow-2xl">
        <p className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-mist-500">
          Switch business
        </p>
        {businesses.map((business) => (
          <button
            key={business.id}
            type="button"
            disabled={pending}
            onClick={() => {
              if (business.id === currentId) return;
              startTransition(async () => {
                await switchBusinessAction(business.id);
                router.refresh();
              });
            }}
            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm transition-colors disabled:opacity-60 ${
              business.id === currentId
                ? "bg-electric-500/12 text-electric-300"
                : "text-mist-300 hover:bg-ink-700"
            }`}
          >
            <span className="truncate">{business.name}</span>
            <span className="ml-2 shrink-0 text-[10px] uppercase tracking-wide text-mist-500">
              {business.role}
            </span>
          </button>
        ))}
      </div>
    </details>
  );
}
