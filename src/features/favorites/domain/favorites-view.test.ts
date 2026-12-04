import assert from "node:assert/strict";
import { test } from "node:test";
import { favoritesView, type FavoritesResult } from "./favorites-view";

const loaded: FavoritesResult<{ id: string }> = { ok: true, requested: ["a", "b", "gone"], items: [{ id: "a" }, { id: "b" }] };

test("waits until the saved list and its products are known", () => {
  assert.equal(favoritesView(false, [], null).status, "loading");
  assert.equal(favoritesView(true, ["a"], null).status, "loading");
  assert.equal(favoritesView(true, ["a", "new"], loaded).status, "loading");
});

test("is empty without favorites or when none is still published", () => {
  assert.equal(favoritesView(true, [], null).status, "empty");
  assert.equal(favoritesView(true, ["gone"], loaded).status, "empty");
});

test("lists in saved order and drops removed ones without a new request", () => {
  assert.deepEqual(favoritesView(true, ["b", "gone", "a"], loaded), { status: "list", items: [{ id: "b" }, { id: "a" }] });
  assert.deepEqual(favoritesView(true, ["a"], loaded), { status: "list", items: [{ id: "a" }] });
});

test("reports a failed load", () => {
  assert.equal(favoritesView(true, ["a"], { ok: false }).status, "error");
});
