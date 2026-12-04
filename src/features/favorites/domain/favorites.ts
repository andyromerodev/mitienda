/** Pure favorite rules: a list of product ids, newest first. */

export const MAX_FAVORITES = 100;

const EMPTY: string[] = [];

export function toggleFavorite(ids: string[], productId: string): string[] {
  if (ids.includes(productId)) return ids.filter((id) => id !== productId);
  return [productId, ...ids].slice(0, MAX_FAVORITES);
}

export function parseFavorites(raw: string | null): string[] {
  if (!raw) return EMPTY;
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return EMPTY;
    return [...new Set(data.filter((id): id is string => typeof id === "string"))].slice(0, MAX_FAVORITES);
  } catch {
    return EMPTY;
  }
}
