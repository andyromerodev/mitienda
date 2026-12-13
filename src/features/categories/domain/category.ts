import { slugify } from "@/lib/utils";

export type Category = { id: string; name: string; slug: string; position: number };

export const MAX_CATEGORY_NAME = 80;

export type ParsedName = { ok: true; name: string; slug: string } | { ok: false; error: string };

export function parseCategoryName(input: string): ParsedName {
  const name = input.trim();
  if (name.length > MAX_CATEGORY_NAME) return { ok: false, error: `Usa como máximo ${MAX_CATEGORY_NAME} caracteres.` };
  const slug = slugify(name);
  if (!slug) return { ok: false, error: "Escribe un nombre con letras o números." };
  return { ok: true, name, slug };
}

/** Position 1 starts a manual order; while everything is 0 the list stays alphabetical. */
export function nextPosition(categories: { position: number }[]): number {
  const last = Math.max(0, ...categories.map((c) => c.position));
  return last === 0 ? 0 : last + 1;
}

export type Direction = "up" | "down";

/** Swaps an id with its neighbour; returns the same list when it cannot move. */
export function moveId(ids: string[], id: string, direction: Direction): string[] {
  const from = ids.indexOf(id);
  const to = from + (direction === "up" ? -1 : 1);
  if (from < 0 || to < 0 || to >= ids.length) return ids;
  const next = [...ids];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}
