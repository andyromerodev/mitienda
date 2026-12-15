/** Pure favorite rules: a list of product ids, newest first. */

export const MAX_FAVORITES = 100;

const EMPTY: string[] = [];

/** Adds a product at the front. A repeat or a full list is returned unchanged. */
export function addFavorite(ids: string[], productId: string): { ids: string[]; added: boolean } {
  if (ids.includes(productId)) return { ids, added: false };
  if (ids.length >= MAX_FAVORITES) return { ids, added: false };
  return { ids: [productId, ...ids], added: true };
}

export function toggleFavorite(ids: string[], productId: string): string[] {
  if (ids.includes(productId)) return ids.filter((id) => id !== productId);
  return [productId, ...ids].slice(0, MAX_FAVORITES);
}

/** Merges local and server favorite ids without duplicates, capped at MAX_FAVORITES. */
export function mergeFavorites(localIds: string[], serverIds: string[]): string[] {
  const seen = new Set<string>();
  const merged: string[] = [];
  for (const id of [...localIds, ...serverIds]) {
    if (!id || seen.has(id)) continue;
    seen.add(id);
    merged.push(id);
    if (merged.length >= MAX_FAVORITES) break;
  }
  return merged;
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
