/** Colors a shop can pick. A closed list so text always stays readable. */
export const SHOP_COLORS = [
  { id: "blue", label: "Azul", hex: "#1d4ed8", darkHex: "#60a5fa" },
  { id: "teal", label: "Turquesa", hex: "#0f766e", darkHex: "#2dd4bf" },
  { id: "green", label: "Verde", hex: "#15803d", darkHex: "#4ade80" },
  { id: "orange", label: "Naranja", hex: "#c2410c", darkHex: "#fb923c" },
  { id: "red", label: "Rojo", hex: "#b91c1c", darkHex: "#f87171" },
  { id: "pink", label: "Rosa", hex: "#be185d", darkHex: "#f472b6" },
  { id: "purple", label: "Morado", hex: "#7e22ce", darkHex: "#c084fc" },
] as const;

export type ShopColor = (typeof SHOP_COLORS)[number];

export function findShopColor(value: string | null | undefined): ShopColor | null {
  return SHOP_COLORS.find((color) => color.id === value) ?? null;
}

/** Both tones of the color, or undefined to keep the default look. globals.css picks one per theme. */
export function shopColorVariables(value: string | null | undefined): Record<`--${string}`, string> | undefined {
  const color = findShopColor(value);
  return color ? { "--shop-light": color.hex, "--shop-dark": color.darkHex } : undefined;
}
