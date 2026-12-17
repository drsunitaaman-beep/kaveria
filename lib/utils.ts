/**
 * Small class-name helper. We deliberately avoid an extra dependency
 * (clsx + tailwind-merge): components in this design system are written so
 * their class lists never conflict, so simple joining is enough.
 */
export type ClassValue =
  | string
  | number
  | null
  | false
  | undefined
  | ClassValue[]
  | Record<string, boolean | null | undefined>;

export function cn(...values: ClassValue[]): string {
  const out: string[] = [];

  for (const value of values) {
    if (!value) continue;
    if (typeof value === "string" || typeof value === "number") {
      out.push(String(value));
    } else if (Array.isArray(value)) {
      const nested = cn(...value);
      if (nested) out.push(nested);
    } else {
      for (const [key, enabled] of Object.entries(value)) {
        if (enabled) out.push(key);
      }
    }
  }

  return out.join(" ");
}

/**
 * Cleans a user search term before it is embedded in a PostgREST filter.
 * Removes characters that have meaning in PostgREST query syntax so a
 * search can never inject extra filters.
 */
export function sanitizeSearchTerm(term: string, maxLength = 80): string {
  return term
    .replace(/[(),."\\%_']/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

/** Formats dates consistently (Indian market default, en-IN). */
export function formatDate(
  value: Date | string | number,
  options: Intl.DateTimeFormatOptions = { dateStyle: "medium" },
  locale = "en-IN",
): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat(locale, options).format(date);
}
