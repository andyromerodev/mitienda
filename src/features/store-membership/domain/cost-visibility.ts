import { canViewFinancials, type StoreRole } from "@/lib/rbac";

export type VariantStock = {
  varianteId: string;
  variante: string;
  sku: string | null;
  productoId: string;
  producto: string;
  stock: number;
  stockMinimo: number;
  costo: string | null;
};

export type VariantMovement = {
  id: string;
  tipo: string;
  cantidad: number;
  costoUnitario: string | null;
  nota: string | null;
  fecha: Date;
  usuario: string | null;
};

export type VisibleVariantStock = Omit<VariantStock, "costo"> & { costo?: string | null };
export type VisibleVariantMovement = Omit<VariantMovement, "costoUnitario"> & { costoUnitario?: string | null };

/** Shapes the variant movements payload, omitting cost fields for roles without financial access. */
export function projectVariantMovements(
  role: StoreRole,
  variante: VariantStock,
  movimientos: VariantMovement[],
): { variante: VisibleVariantStock; movimientos: VisibleVariantMovement[] } {
  if (canViewFinancials(role)) return { variante, movimientos };
  return {
    variante: {
      varianteId: variante.varianteId,
      variante: variante.variante,
      sku: variante.sku,
      productoId: variante.productoId,
      producto: variante.producto,
      stock: variante.stock,
      stockMinimo: variante.stockMinimo,
    },
    movimientos: movimientos.map((movimiento) => ({
      id: movimiento.id,
      tipo: movimiento.tipo,
      cantidad: movimiento.cantidad,
      nota: movimiento.nota,
      fecha: movimiento.fecha,
      usuario: movimiento.usuario,
    })),
  };
}

/** Removes the cost field from a product variant unless the role can view financials. */
export function redactVariantCost<T extends { costo?: unknown }>(
  role: StoreRole,
  variante: T,
): Omit<T, "costo"> & { costo?: T["costo"] } {
  if (canViewFinancials(role)) return variante;
  const copy: Record<string, unknown> = { ...variante };
  delete copy.costo;
  return copy as Omit<T, "costo"> & { costo?: T["costo"] };
}

/** Omits costo from variant update values for roles without financial access, preserving the stored cost. */
export function variantValuesForUpdate<T extends { costo?: unknown }>(
  role: StoreRole,
  values: T,
): Omit<T, "costo"> & { costo?: T["costo"] } {
  if (canViewFinancials(role)) return values;
  const copy: Record<string, unknown> = { ...values };
  delete copy.costo;
  return copy as Omit<T, "costo"> & { costo?: T["costo"] };
}
