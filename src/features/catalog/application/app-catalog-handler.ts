import { ErrorApi, json, ruta } from "@/lib/api-app-response";
import { getCountryConfig } from "@/lib/countries";
import { paymentMethodsForCountry } from "@/lib/metodos-pago";
import type { StoreRole } from "@/lib/rbac";
import { CATALOG_PAGE_SIZE, paginateCatalog, parseCatalogWindow } from "../domain/catalog-delta";

export type CatalogProductRow = {
  varianteId: string;
  productoId: string;
  producto: string;
  marca: string | null;
  variante: string;
  sku: string | null;
  codigoBarras: string | null;
  precio: string | number;
  precioVenta: string | number;
  activa: boolean;
  publicado: boolean;
  stock: number;
  imagen: string | null;
  updatedAt: Date;
};

export type CatalogPriceListRow = {
  id: string;
  nombre: string;
  tipo: string;
  descuentoPorcentaje: string | number | null;
  cantidadMinima: number;
  activa: boolean;
};

export type CatalogVariantPriceRow = {
  listaPrecioId: string;
  varianteId: string;
  precio: string | number;
  cantidadMinima: number | null;
};

export type CatalogData = {
  productos: CatalogProductRow[];
  varianteIds: string[];
  listasPrecios: CatalogPriceListRow[];
  preciosVariante: CatalogVariantPriceRow[];
};

export type CatalogQuery = {
  updatedAfter: Date | null;
  desde: number;
  limite: number;
};

export type CatalogMemberContext = {
  tienda: {
    id: string;
    slug: string;
    nombre: string;
    pais: string;
    moneda: string;
  };
  rol: StoreRole;
};

export type CatalogoGetDeps = {
  miembroApi: (req: Request, slug: string) => Promise<CatalogMemberContext>;
  cargarCatalogo: (tiendaId: string, query: CatalogQuery) => Promise<CatalogData>;
  now: () => Date;
};

/**
 * GET /api/app/tiendas/[slug]/catalogo?updatedAfter=<ISO>&desde=<offset>
 * Returns delta-friendly catalog, active price lists, country/payment config and
 * every existing variant id for offline storage. Pages of 3000 rows with a stable
 * order; `completo: false` carries `siguiente` for the next request.
 */
export function createCatalogoGet(deps: CatalogoGetDeps) {
  return ruta(
    async (req: Request, { params }: { params: Promise<{ slug: string }> }) => {
      const { slug } = await params;
      const { tienda, rol } = await deps.miembroApi(req, slug);

      const parsed = parseCatalogWindow(new URL(req.url).searchParams);
      if (!parsed.ok) throw new ErrorApi(400, parsed.error);
      const { updatedAfter, desde } = parsed.window;

      const serverTime = deps.now().toISOString();
      const datos = await deps.cargarCatalogo(tienda.id, {
        updatedAfter,
        desde,
        limite: CATALOG_PAGE_SIZE + 1,
      });
      const page = paginateCatalog(datos.productos, desde, CATALOG_PAGE_SIZE);
      const countryConfig = getCountryConfig(tienda.pais);

      return json({
        serverTime,
        delta: Boolean(updatedAfter),
        completo: page.completo,
        ...(page.siguiente !== null ? { siguiente: page.siguiente } : {}),
        tienda: {
          id: tienda.id,
          slug: tienda.slug,
          nombre: tienda.nombre,
          pais: countryConfig.code,
          moneda: tienda.moneda,
          locale: countryConfig.locale,
          timeZone: countryConfig.timeZone,
          rol,
        },
        metodosPago: paymentMethodsForCountry(countryConfig.code),
        productos: page.items.map((item) => ({
          ...item,
          precio: Number(item.precio),
          precioVenta: Number(item.precioVenta),
        })),
        listasPrecios: datos.listasPrecios.map((lista) => ({
          ...lista,
          descuentoPorcentaje:
            lista.descuentoPorcentaje != null ? Number(lista.descuentoPorcentaje) : null,
        })),
        preciosVariante: datos.preciosVariante.map((precio) => ({
          ...precio,
          precio: Number(precio.precio),
        })),
        varianteIds: datos.varianteIds,
      });
    },
  );
}
