/** Page size for GET /api/app/tiendas/[slug]/catalogo. */
export const CATALOG_PAGE_SIZE = 3000;

export type CatalogWindow = {
  /** Only return variants changed after this instant. Null means full catalog. */
  updatedAfter: Date | null;
  /** Number of rows to skip when paging. */
  desde: number;
};

export type ParseCatalogWindowResult =
  | { ok: true; window: CatalogWindow }
  | { ok: false; error: string };

/** Parses `updatedAfter` (ISO timestamp) and `desde` (non-negative integer offset). */
export function parseCatalogWindow(params: URLSearchParams): ParseCatalogWindowResult {
  const rawAfter = params.get("updatedAfter");
  let updatedAfter: Date | null = null;
  if (rawAfter) {
    const parsed = new Date(rawAfter);
    if (Number.isNaN(parsed.getTime())) {
      return { ok: false, error: "Parámetro updatedAfter inválido." };
    }
    updatedAfter = parsed;
  }

  const rawDesde = params.get("desde");
  let desde = 0;
  if (rawDesde !== null) {
    if (!/^\d+$/.test(rawDesde)) {
      return { ok: false, error: "Parámetro desde inválido." };
    }
    desde = Number(rawDesde);
    if (!Number.isSafeInteger(desde)) {
      return { ok: false, error: "Parámetro desde inválido." };
    }
  }

  return { ok: true, window: { updatedAfter, desde } };
}

export type CatalogPage<T> = {
  items: T[];
  completo: boolean;
  /** Offset for the next page, or null when every row fit in this page. */
  siguiente: number | null;
};

/**
 * Splits rows fetched with `limit = pageSize + 1` into one page.
 * The extra row tells whether another page exists without a count query.
 */
export function paginateCatalog<T>(
  rows: readonly T[],
  desde: number,
  pageSize: number = CATALOG_PAGE_SIZE,
): CatalogPage<T> {
  if (rows.length <= pageSize) {
    return { items: [...rows], completo: true, siguiente: null };
  }
  return { items: rows.slice(0, pageSize), completo: false, siguiente: desde + pageSize };
}

export type CatalogVariantChange = {
  productUpdatedAt: Date;
  variantUpdatedAt: Date;
  lastMovementAt: Date | null;
};

/**
 * Delta rule for the incremental catalog: a variant is included when its product
 * changed after the cursor, the variant itself changed after the cursor, or it has
 * any inventory movement created after the cursor.
 *
 * The Drizzle adapter mirrors this rule in SQL (see `tiendas__slug__catalogo.ts`).
 */
export function isCatalogChangeAfter(change: CatalogVariantChange, cursor: Date): boolean {
  const limit = cursor.getTime();
  return (
    change.productUpdatedAt.getTime() > limit ||
    change.variantUpdatedAt.getTime() > limit ||
    (change.lastMovementAt !== null && change.lastMovementAt.getTime() > limit)
  );
}
