import assert from "node:assert/strict";
import { test } from "node:test";
import { SHOP_COLORS, THEME_PALETTES, findShopColor, shopColorVariables } from "./shop-color";

/** WCAG relative luminance of a hex color. */
function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

test("every theme text and shop color meets 4.5:1 contrast on background and card", () => {
  for (const [theme, palette] of Object.entries(THEME_PALETTES)) {
    assert.ok(contrast(palette.text, palette.background) >= 4.5, `${theme} text/bg`);
    assert.ok(contrast(palette.text, palette.card) >= 4.5, `${theme} text/card`);
    assert.ok(contrast(palette.secondaryText, palette.background) >= 4.5, `${theme} sec/bg`);
    assert.ok(contrast(palette.secondaryText, palette.card) >= 4.5, `${theme} sec/card`);
  }

  for (const color of SHOP_COLORS) {
    assert.ok(contrast(color.hex, THEME_PALETTES.light.background) >= 4.5, `${color.id} light bg`);
    assert.ok(contrast(color.hex, THEME_PALETTES.light.card) >= 4.5, `${color.id} light card`);
    assert.ok(contrast(color.hex, "#ffffff") >= 4.5, `${color.id} light onAccent`);

    assert.ok(contrast(color.darkHex, THEME_PALETTES.dark.background) >= 4.5, `${color.id} dark bg`);
    assert.ok(contrast(color.darkHex, THEME_PALETTES.dark.card) >= 4.5, `${color.id} dark card`);
    assert.ok(contrast(color.darkHex, "#0a0a0a") >= 4.5, `${color.id} dark onAccent`);

    assert.ok(contrast(color.sandHex, THEME_PALETTES.sand.background) >= 4.5, `${color.id} sand bg`);
    assert.ok(contrast(color.sandHex, THEME_PALETTES.sand.card) >= 4.5, `${color.id} sand card`);
    assert.ok(contrast(color.sandHex, "#ffffff") >= 4.5, `${color.id} sand onAccent`);
  }
});

test("an unknown or missing value keeps the default look", () => {
  for (const value of [null, undefined, "", "#ff0000", "gold"]) {
    assert.equal(findShopColor(value), null);
    assert.equal(shopColorVariables(value), undefined);
  }
});

test("a known color provides all theme tones", () => {
  const blue = findShopColor("blue")!;
  const variables = shopColorVariables("blue")!;
  assert.equal(variables["--shop-light"], blue.hex);
  assert.equal(variables["--shop-dark"], blue.darkHex);
  assert.equal(variables["--shop-sand"], blue.sandHex);
});
