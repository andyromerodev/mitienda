export const THEME_PALETTES = {
  light: {
    background: "#F7F7F8",
    card: "#FFFFFF",
    text: "#141416",
    secondaryText: "#52525B",
    outline: "#E4E4E7",
    textOnAccent: "#FFFFFF",
  },
  dark: {
    background: "#0F0F10",
    card: "#1A1A1D",
    text: "#F4F4F5",
    secondaryText: "#A1A1AA",
    outline: "#2E2E33",
    textOnAccent: "#0A0A0A",
  },
  sand: {
    background: "#F4ECD8",
    card: "#FBF5E6",
    text: "#2B2418",
    secondaryText: "#5C5240",
    outline: "#DDD0B3",
    textOnAccent: "#FFFFFF",
  },
} as const;

/** Colors a shop can pick. A closed list so text always stays readable. */
export const SHOP_COLORS = [
  { id: "blue", label: "Azul", hex: "#1d4ed8", darkHex: "#60a5fa", sandHex: "#1e40af" },
  { id: "teal", label: "Turquesa", hex: "#0f766e", darkHex: "#2dd4bf", sandHex: "#115e59" },
  { id: "green", label: "Verde", hex: "#15803d", darkHex: "#4ade80", sandHex: "#166534" },
  { id: "orange", label: "Naranja", hex: "#c2410c", darkHex: "#fb923c", sandHex: "#9a3412" },
  { id: "red", label: "Rojo", hex: "#b91c1c", darkHex: "#f87171", sandHex: "#991b1b" },
  { id: "pink", label: "Rosa", hex: "#be185d", darkHex: "#f472b6", sandHex: "#9d174d" },
  { id: "purple", label: "Morado", hex: "#7e22ce", darkHex: "#c084fc", sandHex: "#6b21a8" },
] as const;

export type ShopColor = (typeof SHOP_COLORS)[number];

export function findShopColor(value: string | null | undefined): ShopColor | null {
  return SHOP_COLORS.find((color) => color.id === value) ?? null;
}

/** All theme tones of the color, or undefined to keep the default look. globals.css picks one per theme. */
export function shopColorVariables(value: string | null | undefined): Record<`--${string}`, string> | undefined {
  const color = findShopColor(value);
  return color ? { "--shop-light": color.hex, "--shop-dark": color.darkHex, "--shop-sand": color.sandHex } : undefined;
}
