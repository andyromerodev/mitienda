import { SHOP_COLORS, findShopColor } from "../domain/shop-color";

const DEFAULT_OPTION = { id: "", label: "Negro", hex: "#171717" };

/** Swatches as native radios, so it works inside a plain form. */
export function ColorPicker({ name, value }: { name: string; value: string | null }) {
  const selected = findShopColor(value)?.id ?? "";
  return (
    <div role="radiogroup" aria-label="Color de la tienda" className="flex flex-wrap gap-2">
      {[DEFAULT_OPTION, ...SHOP_COLORS].map((color) => (
        <label
          key={color.id}
          className="has-checked:border-foreground has-focus-visible:ring-ring/50 flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-3 text-sm has-checked:font-medium has-focus-visible:ring-[3px]"
        >
          <input type="radio" name={name} value={color.id} defaultChecked={color.id === selected} className="sr-only" />
          <span aria-hidden className="size-5 rounded-full" style={{ backgroundColor: color.hex }} />
          {color.label}
        </label>
      ))}
    </div>
  );
}
