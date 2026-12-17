/**
 * Roles and permissions.
 *
 * The database (RLS) guarantees that a user can only ever touch their own
 * business. This module decides WHICH actions a member of that business may
 * perform. Every server action and page must call `can(...)` - the UI merely
 * reflects it.
 */

export type Role = "owner" | "manager" | "cashier" | "staff";

export const PERMISSIONS = [
  // Business administration
  "business:view",
  "business:manage_settings",
  "business:manage_staff",
  "business:manage_subscription",
  "business:delete",
  "audit:view",
  // Inventory
  "inventory:view",
  "inventory:create",
  "inventory:edit",
  "inventory:adjust",
  "inventory:archive",
  // Sales & billing
  "sales:create",
  "sales:view",
  "sales:cancel",
  "sales:refund",
  // Customers
  "customers:view",
  "customers:manage",
  "customers:export",
  // Orders
  "orders:view",
  "orders:manage",
  // Suppliers
  "suppliers:view",
  "suppliers:manage",
  // Expenses & payments
  "expenses:view",
  "expenses:manage",
  "payments:view",
  "payments:record",
  // Reports
  "reports:view",
  "reports:export",
  // Staff & tasks
  "staff:view",
  "tasks:view",
  "tasks:manage",
  // AI assistant
  "assistant:use",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

const OWNER: readonly Permission[] = PERMISSIONS;

const MANAGER: readonly Permission[] = PERMISSIONS.filter(
  (permission) =>
    permission !== "business:manage_subscription" &&
    permission !== "business:delete",
);

const CASHIER: readonly Permission[] = [
  "business:view",
  "inventory:view",
  "sales:create",
  "sales:view",
  "customers:view",
  "customers:manage",
  "orders:view",
  "orders:manage",
  "payments:record",
  "tasks:view",
  "assistant:use",
];

const STAFF: readonly Permission[] = [
  "business:view",
  "inventory:view",
  "sales:view",
  "customers:view",
  "orders:view",
  "tasks:view",
];

export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  owner: OWNER,
  manager: MANAGER,
  cashier: CASHIER,
  staff: STAFF,
};

export function can(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function isRole(value: string): value is Role {
  return value === "owner" || value === "manager" || value === "cashier" || value === "staff";
}

export const ROLE_LABELS: Record<Role, string> = {
  owner: "Owner",
  manager: "Manager",
  cashier: "Cashier",
  staff: "Staff",
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  owner: "Full control, including subscription and business deletion.",
  manager: "Runs day-to-day operations; cannot manage the subscription.",
  cashier: "Billing, payments and customer service.",
  staff: "Limited read access and assigned tasks.",
};
