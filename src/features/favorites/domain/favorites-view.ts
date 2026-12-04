/** What the favorites screen shows, derived from the saved ids and the last load. */

export type FavoritesResult<Item extends { id: string }> = { ok: true; requested: string[]; items: Item[] } | { ok: false };

export type FavoritesView<Item> = { status: "loading" } | { status: "empty" } | { status: "error" } | { status: "list"; items: Item[] };

export function favoritesView<Item extends { id: string }>(ready: boolean, ids: string[], result: FavoritesResult<Item> | null): FavoritesView<Item> {
  if (!ready) return { status: "loading" };
  if (!ids.length) return { status: "empty" };
  if (!result) return { status: "loading" };
  if (!result.ok) return { status: "error" };
  const requested = new Set(result.requested);
  if (ids.some((id) => !requested.has(id))) return { status: "loading" };
  const byId = new Map(result.items.map((item) => [item.id, item]));
  const items = ids.flatMap((id) => byId.get(id) ?? []);
  return items.length ? { status: "list", items } : { status: "empty" };
}
