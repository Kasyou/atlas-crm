import { describe, expect, it } from "vitest";

import {
  canDeleteOrder,
  canDeleteQuote,
  canEditQuote,
  canTransition,
  deriveReceivableStatus,
} from "@/lib/status";

describe("document status transitions", () => {
  it("allows quote submit, approve, reject and convert", () => {
    expect(canTransition("QUOTE", "DRAFT", "PENDING")).toBe(true);
    expect(canTransition("QUOTE", "PENDING", "APPROVED")).toBe(true);
    expect(canTransition("QUOTE", "PENDING", "REJECTED")).toBe(true);
    expect(canTransition("QUOTE", "APPROVED", "CONVERTED")).toBe(true);
  });

  it("blocks illegal quote transitions", () => {
    expect(canTransition("QUOTE", "APPROVED", "PENDING")).toBe(false);
    expect(canTransition("QUOTE", "CONVERTED", "DRAFT")).toBe(false);
  });

  it("allows order review but not editing after approval", () => {
    expect(canTransition("ORDER", "PENDING", "APPROVED")).toBe(true);
    expect(canTransition("ORDER", "APPROVED", "PENDING")).toBe(false);
  });

  it("derives receivable status from received amount", () => {
    expect(deriveReceivableStatus(10000, 0)).toBe("PENDING");
    expect(deriveReceivableStatus(10000, 4000)).toBe("PARTIAL");
    expect(deriveReceivableStatus(10000, 10000)).toBe("PAID");
  });

  it("guards delete and edit rules", () => {
    expect(canEditQuote("DRAFT")).toBe(true);
    expect(canEditQuote("PENDING")).toBe(false);
    expect(canDeleteQuote("REJECTED")).toBe(true);
    expect(canDeleteOrder("PENDING")).toBe(true);
    expect(canDeleteOrder("APPROVED")).toBe(false);
  });
});
