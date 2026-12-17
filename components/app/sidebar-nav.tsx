"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Bell,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  ListTodo,
  Package,
  ReceiptText,
  Settings,
  Sparkles,
  Truck,
  UserCog,
  Users,
  Wallet,
  History,
  type LucideIcon,
} from "lucide-react";
import type { NavGroupForClient, NavIconName } from "@/components/app/nav-config";
import { cn } from "@/lib/utils";

const ICONS: Record<NavIconName, LucideIcon> = {
  dashboard: LayoutDashboard,
  billing: ReceiptText,
  sales: History,
  inventory: Package,
  orders: ClipboardList,
  customers: Users,
  suppliers: Truck,
  staff: UserCog,
  tasks: ListTodo,
  expenses: Wallet,
  payments: CreditCard,
  reports: BarChart3,
  assistant: Sparkles,
  notifications: Bell,
  subscription: CreditCard,
  settings: Settings,
};

export function SidebarNav({ groups }: { groups: NavGroupForClient[] }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Main" className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
      {groups.map((group) => (
        <div key={group.title}>
          <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-mist-500">
            {group.title}
          </p>
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const Icon = ICONS[item.icon];
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors",
                      active
                        ? "bg-electric-500/12 font-medium text-electric-300"
                        : "text-mist-400 hover:bg-ink-800 hover:text-mist-100",
                    )}
                  >
                    <Icon
                      className={cn(
                        "size-4 shrink-0",
                        active ? "text-electric-400" : "text-mist-500 group-hover:text-mist-300",
                      )}
                      aria-hidden="true"
                    />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function MobileNav({ groups }: { groups: NavGroupForClient[] }) {
  const pathname = usePathname();

  return (
    <details className="group relative lg:hidden">
      <summary className="flex size-10 cursor-pointer list-none items-center justify-center rounded-lg border border-ink-500 text-mist-200 transition-colors hover:bg-ink-800 [&::-webkit-details-marker]:hidden">
        <span className="sr-only">Open navigation</span>
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
        </svg>
      </summary>
      <div className="absolute left-0 top-12 z-50 max-h-[75vh] w-64 overflow-y-auto rounded-xl border border-ink-600 bg-ink-850 p-2 shadow-2xl">
        {groups.map((group) => (
          <div key={group.title} className="mb-2">
            <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-mist-500">
              {group.title}
            </p>
            {group.items.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "block rounded-lg px-2 py-1.5 text-sm",
                    active
                      ? "bg-electric-500/12 text-electric-300"
                      : "text-mist-300 hover:bg-ink-700",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        ))}
      </div>
    </details>
  );
}
