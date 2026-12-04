import assert from "node:assert/strict";
import { test } from "node:test";
import { isDark, nextPreference, parsePreference } from "./theme-preference";

test("anything unknown follows the system", () => {
  for (const raw of [null, "", "blue"]) assert.equal(parsePreference(raw), "system");
  assert.equal(parsePreference("dark"), "dark");
});

test("only the system preference depends on the device", () => {
  assert.equal(isDark("system", true), true);
  assert.equal(isDark("system", false), false);
  assert.equal(isDark("light", true), false);
  assert.equal(isDark("dark", false), true);
});

test("cycles through the three preferences", () => {
  assert.equal(nextPreference("system"), "light");
  assert.equal(nextPreference("light"), "dark");
  assert.equal(nextPreference("dark"), "system");
});
