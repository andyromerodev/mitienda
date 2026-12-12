/**
 * Pure domain rules for differentiated price lists (retail, wholesale, state/institutional).
 * Zero React/Next/Drizzle dependencies.
 */

export type PriceListType = "minorista" | "mayorista" | "estatal";

export const PRICE_LIST_TYPE_LABELS: Record<PriceListType, string> = {
  minorista: "Minorista",
  mayorista: "Mayorista",
  estatal: "Estatal / Institucional",
};

export interface PriceListRule {
  id: string;
  nombre: string;
  tipo: PriceListType;
  descuentoPorcentaje: number | null;
  cantidadMinima: number;
  activa: boolean;
}

export interface VariantPriceOverride {
  listaPrecioId: string;
  varianteId: string;
  precio: number;
  cantidadMinima: number | null;
}

export interface ResolvedPrice {
  unitPrice: number;
  appliedListId: string | null;
  reason: "base" | "override" | "discount" | "min_qty_not_met";
}

function roundCents(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Computes the effective unit price for a variant given an optional price list and quantity.
 * - Specific variant override takes precedence over the list's global percentage discount.
 * - Minimum quantity (override's or list's) must be met; otherwise falls back to `salePrice ?? basePrice`.
 */
export function resolveEffectivePrice(params: {
  basePrice: number;
  salePrice?: number | null;
  quantity: number;
  priceList?: PriceListRule | null;
  override?: VariantPriceOverride | null;
}): ResolvedPrice {
  const { basePrice, salePrice, quantity, priceList, override } = params;
  const fallback = salePrice != null && salePrice > 0 && salePrice < basePrice ? salePrice : basePrice;

  if (!priceList || !priceList.activa) {
    return { unitPrice: roundCents(fallback), appliedListId: null, reason: "base" };
  }

  const minQty = Math.max(1, override?.cantidadMinima ?? priceList.cantidadMinima ?? 1);
  if (quantity < minQty) {
    return { unitPrice: roundCents(fallback), appliedListId: null, reason: "min_qty_not_met" };
  }

  if (override && Number.isFinite(override.precio) && override.precio > 0) {
    return {
      unitPrice: roundCents(override.precio),
      appliedListId: priceList.id,
      reason: "override",
    };
  }

  const pct = priceList.descuentoPorcentaje;
  if (pct != null && Number.isFinite(pct) && pct > 0 && pct <= 100) {
    const discounted = roundCents(basePrice * (1 - pct / 100));
    return {
      unitPrice: discounted,
      appliedListId: priceList.id,
      reason: "discount",
    };
  }

  return { unitPrice: roundCents(fallback), appliedListId: null, reason: "base" };
}
