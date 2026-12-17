import type { Permission } from "@/lib/permissions";

export type NavIconName =
  | "dashboard"
  | "billing"
  | "sales"
  | "inventory"
  | "orders"
  | "customers"
  | "suppliers"
  | "staff"
  | "tasks"
  | "expenses"
  | "payments"
  | "reports"
  | "assistant"
  | "notifications"
  | "subscription"
  | "settings";

export interface NavItem {
  href: string;
  label: string;
  icon: NavIconName;
  permission: Permission;
}

export interface NavGroup {
  title: string;
  items: readonly NavItem[];
}

export const NAV_GROUPS: readonly NavGroup[] = [
  {
    title: "Overview",
    items: [{ href: "/dashboard", label: "Dashboard", icon: "dashboard", permission: "business:view" }],
  },
  {
    title: "Operations",
    items: [
      { href: "/billing", label: "Billing", icon: "billing", permission: "sales:create" },
      { href: "/sales", label: "Sales", icon: "sales", permission: "sales:view" },
      { href: "/inventory", label: "Inventory", icon: "inventory", permission: "inventory:view" },
      { href: "/orders", label: "Orders", icon: "orders", permission: "orders:view" },
    ],
  },
  {
    title: "People",
    items: [
      { href: "/customers", label: "Customers", icon: "customers", permission: "customers:view" },
      { href: "/suppliers", label: "Suppliers", icon: "suppliers", permission: "suppliers:view" },
      { href: "/staff", label: "Staff", icon: "staff", permission: "staff:view" },
      { href: "/tasks", label: "Tasks", icon: "tasks", permission: "tasks:view" },
    ],
  },
  {
    title: "Finance",
    items: [
      { href: "/expenses", label: "Expenses", icon: "expenses", permission: "expenses:view" },
      { href: "/payments", label: "Payments", icon: "payments", permission: "payments:view" },
      { href: "/reports", label: "Reports", icon: "reports", permission: "reports:view" },
    ],
  },
  {
    title: "Intelligence",
    items: [
      { href: "/assistant", label: "AI Assistant", icon: "assistant", permission: "assistant:use" },
      { href: "/notifications", label: "Notifications", icon: "notifications", permission: "business:view" },
    ],
  },
  {
    title: "Account",
    items: [
      { href: "/subscription", label: "Subscription", icon: "subscription", permission: "business:view" },
      { href: "/settings", label: "Settings", icon: "settings", permission: "business:view" },
    ],
  },
];

export interface NavItemForClient {
  href: string;
  label: string;
  icon: NavIconName;
}

export interface NavGroupForClient {
  title: string;
  items: NavItemForClient[];
}
