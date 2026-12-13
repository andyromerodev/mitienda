import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_FAVORITES, parseFavorites, toggleFavorite } from "./favorites";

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

test("parseFavorites drops invalid data and repeats", () => {
  for (const raw of [null, "", "{", "{}"]) assert.deepEqual(parseFavorites(raw), []);
  assert.deepEqual(parseFavorites(JSON.stringify(["a", 1, null, "a", "b"])), ["a", "b"]);
});

test("parseFavorites returns a stable empty list", () => {
  assert.equal(parseFavorites(null), parseFavorites("{"));
});
