const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID.test(value);
}

export type ParsedClientId = { ok: true; id: string | null } | { ok: false };

/** Optional id chosen by the client so a repeated create is recognized. */
export function parseClientId(value: unknown): ParsedClientId {
  if (value == null || value === "") return { ok: true, id: null };
  if (typeof value !== "string" || !isUuid(value)) return { ok: false };
  return { ok: true, id: value.toLowerCase() };
}

/** Rows to skip in a paged list; null when the parameter is not a valid offset. */
export function parseOffset(value: string | null): number | null {
  if (value === null) return 0;
  if (!/^\d+$/.test(value)) return null;
  const offset = Number(value);
  return Number.isSafeInteger(offset) ? offset : null;
}
