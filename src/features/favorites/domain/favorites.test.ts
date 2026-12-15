import assert from "node:assert/strict";
import { test } from "node:test";
import { addFavorite, MAX_FAVORITES, mergeFavorites, parseFavorites, toggleFavorite } from "./favorites";

test("toggleFavorite adds the newest first and removes on a second toggle", () => {
  assert.deepEqual(toggleFavorite(["a"], "b"), ["b", "a"]);
  assert.deepEqual(toggleFavorite(["b", "a"], "b"), ["a"]);
});

test("toggleFavorite keeps at most the maximum, dropping the oldest", () => {
  const full = Array.from({ length: MAX_FAVORITES }, (_, i) => String(i));
  const next = toggleFavorite(full, "new");
  assert.equal(next.length, MAX_FAVORITES);
  assert.equal(next[0], "new");
  assert.ok(!next.includes(String(MAX_FAVORITES - 1)));
});

test("addFavorite keeps an existing id and refuses a new one when full", () => {
  assert.deepEqual(addFavorite(["a"], "a"), { ids: ["a"], added: false });
  const full = Array.from({ length: MAX_FAVORITES }, (_, i) => String(i));
  assert.equal(addFavorite(full, "new").added, false);
});

test("parseFavorites drops invalid data and repeats", () => {
  for (const raw of [null, "", "{", "{}"]) assert.deepEqual(parseFavorites(raw), []);
  assert.deepEqual(parseFavorites(JSON.stringify(["a", 1, null, "a", "b"])), ["a", "b"]);
});

test("parseFavorites returns a stable empty list", () => {
  assert.equal(parseFavorites(null), parseFavorites("{"));
});

test("mergeFavorites unions local and server ids without duplicates and respects cap", () => {
  assert.deepEqual(mergeFavorites(["a", "b"], ["b", "c"]), ["a", "b", "c"]);
  const local = Array.from({ length: 60 }, (_, i) => `l-${i}`);
  const server = Array.from({ length: 60 }, (_, i) => `s-${i}`);
  const merged = mergeFavorites(local, server);
  assert.equal(merged.length, MAX_FAVORITES);
  assert.equal(merged[0], "l-0");
  assert.equal(merged[59], "l-59");
  assert.equal(merged[60], "s-0");
});
