import { describe, expect, it } from "vitest";

import { canApproveExpense, canViewExpense } from "@/lib/expense-access";

const expense = { applicantId: "sales-1" };

describe("expense access", () => {
  it("lets finance and admin view all expenses", () => {
    expect(canViewExpense("FINANCE", "finance-1", expense)).toBe(true);
    expect(canViewExpense("ADMIN", "admin-1", expense)).toBe(true);
  });

  it("limits sales to their own expenses", () => {
    expect(canViewExpense("SALES", "sales-1", expense)).toBe(true);
    expect(canViewExpense("SALES", "sales-2", expense)).toBe(false);
  });

  it("lets only finance and admin approve", () => {
    expect(canApproveExpense("FINANCE")).toBe(true);
    expect(canApproveExpense("ADMIN")).toBe(true);
    expect(canApproveExpense("SALES")).toBe(false);
  });
});
