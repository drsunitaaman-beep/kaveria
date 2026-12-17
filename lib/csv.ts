/**
 * CSV utilities for data exports.
 *
 * Security notes:
 *  - Cells are quoted and internal quotes doubled (RFC 4180).
 *  - Cells starting with = + - @ are prefixed with a tab so spreadsheet
 *    software cannot execute them as formulas (CSV injection).
 */

const RISKY_PREFIX = /^[=+\-@\t\r]/;

export function csvCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  let text = String(value);
  if (RISKY_PREFIX.test(text)) {
    text = `'${text}`;
  }
  if (/[",\n\r]/.test(text)) {
    return `"${text.replaceAll('"', '""')}"`;
  }
  return text;
}

export function toCsv(headers: string[], rows: unknown[][]): string {
  const lines = [headers.map(csvCell).join(",")];
  for (const row of rows) {
    lines.push(row.map(csvCell).join(","));
  }
  // BOM keeps Indian currency and non-ASCII names readable in Excel.
  return `\uFEFF${lines.join("\r\n")}`;
}
