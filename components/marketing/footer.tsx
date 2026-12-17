import Link from "next/link";
import { Logo } from "@/components/ui/logo";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { href: "/features", label: "Features" },
      { href: "/pricing", label: "Pricing" },
      { href: "/register", label: "Start free trial" },
      { href: "/login", label: "Log in" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about", label: "About" },
      { href: "/contact", label: "Contact" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/legal/privacy", label: "Privacy Policy" },
      { href: "/legal/terms", label: "Terms & Conditions" },
      { href: "/legal/refund", label: "Refund Policy" },
      { href: "/legal/cookies", label: "Cookie Policy" },
      { href: "/legal/acceptable-use", label: "Acceptable Use" },
      { href: "/security", label: "Security" },
    ],
  },
] as const;

export function MarketingFooter() {
  return (
    <footer className="border-t border-ink-600/60 bg-ink-950">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="space-y-4">
          <Logo />
          <p className="max-w-xs text-sm text-mist-400">
            Business, Simplified. One workspace for inventory, billing,
            customers, orders and growth.
          </p>
          <p className="text-xs text-mist-500">
            Made for retail, grocery and wholesale businesses. Built for India,
            designed for the world.
          </p>
        </div>

        {COLUMNS.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <p className="mb-3 font-display text-sm font-semibold text-mist-100">
              {column.title}
            </p>
            <ul className="space-y-2">
              {column.links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-mist-400 transition-colors hover:text-mist-100"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="border-t border-ink-600/60">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-2 px-4 py-5 text-xs text-mist-500 sm:flex-row sm:items-center sm:px-6">
          <p>© {new Date().getFullYear()} KAVERIA. All rights reserved.</p>
          <p>Business, Simplified.</p>
        </div>
      </div>
    </footer>
  );
}
