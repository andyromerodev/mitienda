import assert from "node:assert/strict";
import { test } from "node:test";
import { isDark, nextPreference, parsePreference, resolveTheme } from "./theme-preference";

test("anything unknown follows the system", () => {
  for (const raw of [null, "", "blue"]) assert.equal(parsePreference(raw), "system");
  assert.equal(parsePreference("dark"), "dark");
  assert.equal(parsePreference("sand"), "sand");
});

test("only the system preference depends on the device", () => {
  assert.equal(isDark("system", true), true);
  assert.equal(isDark("system", false), false);
  assert.equal(isDark("light", true), false);
  assert.equal(isDark("dark", false), true);
  assert.equal(isDark("sand", true), false);
  assert.equal(resolveTheme("system", true), "dark");
  assert.equal(resolveTheme("system", false), "light");
  assert.equal(resolveTheme("sand", true), "sand");
  assert.equal(resolveTheme("sand", false), "sand");
});

test("cycles through the four preferences", () => {
  assert.equal(nextPreference("system"), "light");
  assert.equal(nextPreference("light"), "dark");
  assert.equal(nextPreference("dark"), "sand");
  assert.equal(nextPreference("sand"), "system");
});
