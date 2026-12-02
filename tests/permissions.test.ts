import { describe, expect, it } from "vitest";

import {
  canAssignCustomers,
  canManageUsers,
  canViewAllCustomers,
  customerScopeFor,
} from "@/lib/permissions";

describe("permissions", () => {
  it("only lets admins manage users and assignments", () => {
    expect(canManageUsers("ADMIN")).toBe(true);
    expect(canManageUsers("SALES")).toBe(false);
    expect(canAssignCustomers("ADMIN")).toBe(true);
    expect(canAssignCustomers("FINANCE")).toBe(false);
  });

  it("scopes customer lists by role", () => {
    expect(canViewAllCustomers("ADMIN")).toBe(true);
    expect(canViewAllCustomers("FINANCE")).toBe(true);
    expect(canViewAllCustomers("SALES")).toBe(false);
    expect(customerScopeFor("SALES", "mine")).toBe("mine");
    expect(customerScopeFor("SALES", "unassigned")).toBe("unassigned");
    expect(customerScopeFor("FINANCE", "mine")).toBe("all");
  });
});
