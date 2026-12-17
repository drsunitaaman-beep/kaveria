import { describe, expect, it } from "vitest";
import {
  computeBillTotals,
  computeChangePaise,
  computeLineTotalPaise,
  formatINR,
  paiseToRupeeString,
  parseRupeesToPaise,
  roundHalfAwayFromZero,
} from "../lib/money";

describe("parseRupeesToPaise", () => {
  it("parses whole rupees", () => {
    expect(parseRupeesToPaise("120")).toBe(12000);
  });

  it("parses one and two decimals", () => {
    expect(parseRupeesToPaise("120.5")).toBe(12050);
    expect(parseRupeesToPaise("120.05")).toBe(12005);
  });

  it("accepts the ₹ symbol, commas and spaces", () => {
    expect(parseRupeesToPaise("₹1,234.50")).toBe(123450);
    expect(parseRupeesToPaise(" 99.99 ")).toBe(9999);
  });

  it("rejects invalid input", () => {
    expect(parseRupeesToPaise("")).toBeNull();
    expect(parseRupeesToPaise("abc")).toBeNull();
    expect(parseRupeesToPaise("-5")).toBeNull();
    expect(parseRupeesToPaise("12.345")).toBeNull();
    expect(parseRupeesToPaise("1.2.3")).toBeNull();
  });
});

describe("paiseToRupeeString", () => {
  it("formats for inputs", () => {
    expect(paiseToRupeeString(12050)).toBe("120.50");
    expect(paiseToRupeeString(0)).toBe("0.00");
  });
});

describe("roundHalfAwayFromZero", () => {
  it("rounds halves away from zero like Indian invoices", () => {
    expect(roundHalfAwayFromZero(2.5)).toBe(3);
    expect(roundHalfAwayFromZero(-2.5)).toBe(-3);
    expect(roundHalfAwayFromZero(2.4)).toBe(2);
  });
});

describe("computeLineTotalPaise", () => {
  it("multiplies with decimal quantities", () => {
    expect(computeLineTotalPaise({ unitPricePaise: 5050, quantity: 1.5 })).toBe(7575);
  });

  it("applies the line discount", () => {
    expect(computeLineTotalPaise({ unitPricePaise: 10000, quantity: 2, discountPaise: 500 })).toBe(19500);
  });

  it("rejects impossible lines", () => {
    expect(() => computeLineTotalPaise({ unitPricePaise: 100, quantity: 0 })).toThrow();
    expect(() => computeLineTotalPaise({ unitPricePaise: -100, quantity: 1 })).toThrow();
    expect(() => computeLineTotalPaise({ unitPricePaise: 100, quantity: 1, discountPaise: 500 })).toThrow();
    expect(() => computeLineTotalPaise({ unitPricePaise: 100.5, quantity: 1 })).toThrow();
  });
});

describe("computeBillTotals", () => {
  const lines = [
    { unitPricePaise: 10000, quantity: 2 }, // 20000
    { unitPricePaise: 5050, quantity: 1.5 }, // 7575
  ];

  it("computes exclusive tax", () => {
    const totals = computeBillTotals({ lines, taxPercent: 18 });
    expect(totals.subtotalPaise).toBe(27575);
    expect(totals.taxPaise).toBe(4964); // 27575 * 18% = 4963.5 -> 4964
    expect(totals.totalPaise).toBe(32539);
  });

  it("computes inclusive tax by extraction", () => {
    const totals = computeBillTotals({ lines, taxPercent: 18, taxInclusive: true });
    expect(totals.totalPaise).toBe(27575);
    expect(totals.taxPaise).toBe(4206);
    expect(totals.taxablePaise).toBe(23369);
  });

  it("applies a bill discount before tax", () => {
    const totals = computeBillTotals({ lines, taxPercent: 18, billDiscountPaise: 575 });
    expect(totals.subtotalPaise).toBe(27575);
    expect(totals.taxPaise).toBe(4860);
    expect(totals.totalPaise).toBe(31860);
  });

  it("handles zero tax", () => {
    const totals = computeBillTotals({ lines });
    expect(totals.taxPaise).toBe(0);
    expect(totals.totalPaise).toBe(27575);
  });

  it("rejects invalid bills", () => {
    expect(() => computeBillTotals({ lines: [] })).toThrow();
    expect(() => computeBillTotals({ lines, billDiscountPaise: 999999 })).toThrow();
    expect(() => computeBillTotals({ lines, taxPercent: -1 })).toThrow();
    expect(() => computeBillTotals({ lines, taxPercent: 101 })).toThrow();
  });
});

describe("computeChangePaise", () => {
  it("returns change", () => {
    expect(computeChangePaise(10000, 20000)).toBe(10000);
    expect(computeChangePaise(10000, 10000)).toBe(0);
  });

  it("rejects underpayment", () => {
    expect(() => computeChangePaise(10000, 9000)).toThrow();
  });
});

describe("formatINR", () => {
  it("formats Indian rupees", () => {
    const formatted = formatINR(123450);
    expect(formatted).toContain("1,234.50");
    expect(formatINR(-100)).toContain("1.00");
  });
});
