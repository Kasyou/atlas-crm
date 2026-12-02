import { describe, expect, it } from "vitest";

import {
  calcLineTotalCents,
  calcSubtotalCents,
  fromCents,
  toCents,
} from "@/lib/money";

describe("money", () => {
  it("parses decimal strings into integer cents", () => {
    expect(toCents("12.34")).toBe(1234);
    expect(toCents("0.1")).toBe(10);
    expect(toCents("1,200.00")).toBe(120000);
    expect(toCents("0")).toBe(0);
  });

  it("parses numbers without floating point drift", () => {
    expect(toCents(12.34)).toBe(1234);
    expect(toCents(0.1 + 0.2)).toBe(30);
  });

  it("rejects invalid amounts", () => {
    expect(() => toCents("1.234")).toThrow();
    expect(() => toCents("abc")).toThrow();
  });

  it("formats cents and calculates line totals", () => {
    expect(fromCents(1234)).toBe("12.34");
    expect(calcSubtotalCents(1250, 3)).toBe(3750);
    expect(
      calcLineTotalCents([
        { unitPriceCents: 1250, quantity: 3 },
        { unitPriceCents: 500, quantity: 2 },
      ]),
    ).toBe(4750);
  });

  it("rejects non-positive quantities", () => {
    expect(() => calcSubtotalCents(100, 0)).toThrow();
    expect(() => calcSubtotalCents(100, 1.5)).toThrow();
  });
});
