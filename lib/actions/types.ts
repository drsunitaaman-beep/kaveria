/** Shared shape for server-action results rendered by forms. */
export interface ActionResult {
  ok: boolean;
  message: string;
  fieldErrors?: Record<string, string>;
}
