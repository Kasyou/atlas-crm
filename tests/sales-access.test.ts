import { describe, expect, it } from "vitest";

import {
  canApproveOrder,
  canApproveQuote,
  canConvertQuote,
  canDeleteQuote,
  canEditQuote,
  canViewOrder,
  canViewQuote,
} from "@/lib/sales-access";

const quote = { ownerId: "sales-1", status: "DRAFT" };
const order = { ownerId: "sales-1", status: "PENDING" };

describe("quote and order access", () => {
  it("scopes quotes to the owner unless admin/finance", () => {
    expect(canViewQuote("SALES", "sales-1", quote)).toBe(true);
    expect(canViewQuote("SALES", "sales-2", quote)).toBe(false);
    expect(canViewQuote("FINANCE", "finance-1", quote)).toBe(true);
    expect(canViewQuote("ADMIN", "admin-1", quote)).toBe(true);
  });

  it("only edits draft or rejected quotes", () => {
    expect(canEditQuote("SALES", "sales-1", quote)).toBe(true);
    expect(
      canEditQuote("SALES", "sales-1", { ...quote, status: "REJECTED" }),
    ).toBe(true);
    expect(
      canEditQuote("SALES", "sales-1", { ...quote, status: "PENDING" }),
    ).toBe(false);
    expect(canEditQuote("FINANCE", "finance-1", quote)).toBe(false);
  });

  it("lets finance and admin approve, but not sales", () => {
    expect(canApproveQuote("FINANCE")).toBe(true);
    expect(canApproveQuote("ADMIN")).toBe(true);
    expect(canApproveQuote("SALES")).toBe(false);
    expect(canApproveOrder("FINANCE")).toBe(true);
    expect(canApproveOrder("SALES")).toBe(false);
  });

  it("converts only approved quotes by owner or admin", () => {
    expect(
      canConvertQuote("SALES", "sales-1", { ...quote, status: "APPROVED" }),
    ).toBe(true);
    expect(
      canConvertQuote("SALES", "sales-2", { ...quote, status: "APPROVED" }),
    ).toBe(false);
    expect(
      canConvertQuote("FINANCE", "finance-1", { ...quote, status: "APPROVED" }),
    ).toBe(false);
  });

  it("deletes only draft/rejected quotes", () => {
    expect(canDeleteQuote("SALES", "sales-1", quote)).toBe(true);
    expect(
      canDeleteQuote("SALES", "sales-1", { ...quote, status: "APPROVED" }),
    ).toBe(false);
  });

  it("scopes orders to the owner unless admin/finance", () => {
    expect(canViewOrder("SALES", "sales-1", order)).toBe(true);
    expect(canViewOrder("SALES", "sales-2", order)).toBe(false);
    expect(canViewOrder("FINANCE", "finance-1", order)).toBe(true);
  });
});
