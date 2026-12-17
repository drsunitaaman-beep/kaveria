import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";
import { Logo } from "@/components/ui/logo";

const POINTS = [
  "7-day free trial - no card required",
  "Inventory, billing, customers and reports",
  "Offline-first billing for your counter",
];

export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="surface-page grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      {/* Brand panel */}
      <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-ink-600/50 p-10 lg:flex">
        <div className="pointer-events-none absolute inset-0 bg-grid" aria-hidden="true" />
        <div className="relative">
          <Logo />
        </div>
        <div className="relative max-w-sm space-y-6">
          <p className="font-display text-3xl font-semibold leading-tight tracking-tight">
            Business,
            <br />
            <span className="text-gradient-brand">Simplified.</span>
          </p>
          <ul className="space-y-3">
            {POINTS.map((point) => (
              <li key={point} className="flex items-start gap-2.5 text-sm text-mist-300">
                <span className="mt-0.5 flex size-4.5 shrink-0 items-center justify-center rounded-full bg-success-500/15 text-success-400">
                  <Check className="size-3" aria-hidden="true" />
                </span>
                {point}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-mist-500">
          © {new Date().getFullYear()} KAVERIA
        </p>
      </aside>

      {/* Form panel */}
      <main id="main-content" className="flex flex-col px-4 py-8 sm:px-8">
        <div className="flex items-center justify-between lg:hidden">
          <Logo />
        </div>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-md">{children}</div>
        </div>
        <div className="mx-auto flex w-full max-w-md items-center justify-between text-xs text-mist-500">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-md py-1 transition-colors hover:text-mist-200"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Back to home
          </Link>
          <Link href="/pricing" className="transition-colors hover:text-mist-200">
            Pricing
          </Link>
        </div>
      </main>
    </div>
  );
}
