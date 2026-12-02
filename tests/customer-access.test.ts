import { describe, expect, it } from "vitest";

import {
  canAcceptCustomer,
  canConvertCustomer,
  canEditCustomer,
  canViewCustomer,
} from "@/lib/customer-access";

const base = {
  ownerId: "sales-1",
  acceptedAt: new Date("2026-11-01"),
  status: "LEAD",
};

describe("customer access rules", () => {
  it("lets admins and finance view every customer", () => {
    expect(canViewCustomer("ADMIN", "admin-1", base)).toBe(true);
    expect(canViewCustomer("FINANCE", "finance-1", base)).toBe(true);
  });

  it("limits sales to owned or unassigned customers", () => {
    expect(canViewCustomer("SALES", "sales-1", base)).toBe(true);
    expect(canViewCustomer("SALES", "sales-2", base)).toBe(false);
    expect(
      canViewCustomer("SALES", "sales-2", { ...base, ownerId: null }),
    ).toBe(true);
  });

  it("requires acceptance before editing or converting", () => {
    const pending = { ...base, acceptedAt: null };
    expect(canEditCustomer("SALES", "sales-1", base)).toBe(true);
    expect(canEditCustomer("SALES", "sales-1", pending)).toBe(false);
    expect(canConvertCustomer("SALES", "sales-1", pending)).toBe(false);
    expect(canConvertCustomer("SALES", "sales-1", base)).toBe(true);
    expect(canConvertCustomer("SALES", "sales-1", { ...base, status: "ACTIVE" })).toBe(false);
  });

  it("lets only the assigned sales accept a pending customer", () => {
    const pending = { ...base, acceptedAt: null };
    expect(canAcceptCustomer("SALES", "sales-1", pending)).toBe(true);
    expect(canAcceptCustomer("SALES", "sales-2", pending)).toBe(false);
    expect(canAcceptCustomer("SALES", "sales-1", base)).toBe(false);
  });
});
