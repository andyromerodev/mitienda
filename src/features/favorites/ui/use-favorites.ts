"use client";

import { useCallback, useSyncExternalStore } from "react";
import { parseFavorites, toggleFavorite } from "../domain/favorites";

/** Favorites saved in this browser, one key per shop. Falls back to memory. */

const listeners = new Set<() => void>();
const reads = new Map<string, { raw: string | null; ids: string[] }>();
const memory = new Map<string, string[]>();
const EMPTY: string[] = [];

function read(key: string): string[] {
  if (memory.has(key)) return memory.get(key)!;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(key);
  } catch {}
  const previous = reads.get(key);
  if (previous && previous.raw === raw) return previous.ids;
  const ids = parseFavorites(raw);
  reads.set(key, { raw, ids });
  return ids;
}

function write(key: string, ids: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(ids));
    memory.delete(key);
  } catch {
    memory.set(key, ids);
  }
  listeners.forEach((notify) => notify());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function useFavorites(slug: string) {
  const key = `mitienda-favoritos-${slug}`;
  const ids = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => EMPTY,
  );
  /** False while rendering the server version: the saved list is not known yet. */
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const toggle = useCallback((productId: string) => write(key, toggleFavorite(read(key), productId)), [key]);
  return { ids, ready, toggle };
}
