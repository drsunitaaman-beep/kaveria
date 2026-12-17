import { describe, expect, it } from "vitest";
import { csvCell, toCsv } from "../lib/csv";

describe("csvCell", () => {
  it("escapes quotes and commas", () => {
    expect(csvCell('he said "hi", twice')).toBe('"he said ""hi"", twice"');
  });

  it("handles newlines", () => {
    expect(csvCell("line1\nline2")).toBe('"line1\nline2"');
  });

  it("neutralises spreadsheet formula injection", () => {
    expect(csvCell("=HYPERLINK(evil)")).toBe("'=HYPERLINK(evil)");
    expect(csvCell("+1+1")).toBe("'+1+1");
    expect(csvCell("-cmd")).toBe("'-cmd");
    expect(csvCell("@SUM(A1)")).toBe("'@SUM(A1)");
  });

  it("renders null and empty", () => {
    expect(csvCell(null)).toBe("");
    expect(csvCell(undefined)).toBe("");
    expect(csvCell(12)).toBe("12");
  });
});

describe("toCsv", () => {
  it("joins headers and rows with CRLF and adds a BOM", () => {
    const csv = toCsv(["Name", "Amount"], [["Rice", 120], ["Dal, 1kg", 90]]);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toBe('\uFEFFName,Amount\r\nRice,120\r\n"Dal, 1kg",90');
  });
});
