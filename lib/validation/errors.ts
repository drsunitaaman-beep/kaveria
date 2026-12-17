import type { z } from "zod";

/** Flattens Zod issues into { field: firstMessage } for form display. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? String(issue.path[0]) : "_form";
    result[key] ??= issue.message;
  }
  return result;
}

/**
 * Database errors -> safe, human messages.
 * Postgres details are never shown to the user.
 */
const SAFE_CODES: Record<string, string> = {
  "23505": "That value already exists - check for a duplicate.",
  "23503": "A related record was not found.",
  "23514": "Some values are invalid. Check the form and try again.",
  "42501": "You do not have permission to do that.",
  "28000": "Your session has expired. Please sign in again.",
  P0003: "Your trial or subscription has ended. Choose a plan to continue.",
  P0005: "A business must keep at least one owner.",
  P0006: "That person is not an active member of this business.",
  P0008: "Stock can only be changed through the stock tools.",
};

/** Codes whose database message is already written for users. */
const PASS_THROUGH = new Set(["P0002", "P0004", "P0007", "P0009"]);

export function friendlyDbError(
  error: { code?: string; message?: string } | null | undefined,
): string {
  if (!error) return "Something went wrong. Please try again.";
  const code = error.code ?? "";
  if (PASS_THROUGH.has(code) && error.message) return error.message;
  return SAFE_CODES[code] ?? "Something went wrong. Please try again.";
}
