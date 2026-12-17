import { describe, expect, it } from "vitest";
import { can, ROLE_PERMISSIONS } from "../lib/permissions";

describe("role permissions", () => {
  it("owners can do everything, including subscription management", () => {
    expect(can("owner", "business:manage_subscription")).toBe(true);
    expect(can("owner", "business:delete")).toBe(true);
    expect(can("owner", "sales:cancel")).toBe(true);
  });

  it("managers run operations but cannot manage the subscription or delete the business", () => {
    expect(can("manager", "inventory:edit")).toBe(true);
    expect(can("manager", "sales:cancel")).toBe(true);
    expect(can("manager", "business:manage_subscription")).toBe(false);
    expect(can("manager", "business:delete")).toBe(false);
  });

  it("cashiers can bill and serve customers but not touch expenses or settings", () => {
    expect(can("cashier", "sales:create")).toBe(true);
    expect(can("cashier", "payments:record")).toBe(true);
    expect(can("cashier", "expenses:view")).toBe(false);
    expect(can("cashier", "inventory:edit")).toBe(false);
    expect(can("cashier", "business:manage_staff")).toBe(false);
    expect(can("cashier", "reports:export")).toBe(false);
  });

  it("staff are read-only for operations", () => {
    expect(can("staff", "inventory:view")).toBe(true);
    expect(can("staff", "sales:view")).toBe(true);
    expect(can("staff", "sales:create")).toBe(false);
    expect(can("staff", "customers:manage")).toBe(false);
    expect(can("staff", "tasks:view")).toBe(true);
    expect(can("staff", "tasks:manage")).toBe(false);
  });

  it("every role keeps the basic view permission", () => {
    for (const role of Object.keys(ROLE_PERMISSIONS)) {
      expect(can(role as keyof typeof ROLE_PERMISSIONS, "business:view")).toBe(true);
    }
  });
});
