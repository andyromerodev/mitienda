import { getCountryConfig } from "@/lib/countries";
import { ErrorApi, json, ruta } from "@/lib/api-app-response";
import { isUuid } from "@/features/products/domain/product-input";
import { canViewFinancials, type StoreRole } from "@/lib/rbac";
import {
  projectVariantMovements,
  redactVariantCost,
  type VariantMovement,
  type VariantStock,
} from "../domain/cost-visibility";
import { permissionsForRole } from "../domain/member-permissions";

export type MemberStoreRow = {
  tienda: {
    id: string;
    slug: string;
    nombre: string;
    rubro: string;
    estado: string;
    planVenceEn: Date | null;
    moneda: string;
  };
  rol: StoreRole;
};

export type TiendasGetDeps = {
  usuarioApi: (req: Request) => Promise<{ id: string }>;
  misTiendas: (usuarioId: string) => Promise<MemberStoreRow[]>;
};

/** GET /api/app/tiendas → tiendas del usuario con su rol y permisos. */
export function createTiendasGet(deps: TiendasGetDeps) {
  return ruta<unknown>(async (req: Request) => {
    const usuario = await deps.usuarioApi(req);
    const filas = await deps.misTiendas(usuario.id);
    return json({
      tiendas: filas.map(({ tienda, rol }) => ({
        id: tienda.id,
        slug: tienda.slug,
        nombre: tienda.nombre,
        rubro: tienda.rubro,
        rol,
        permisos: permissionsForRole(rol),
        estado: tienda.estado,
        planVenceEn: tienda.planVenceEn,
        moneda: tienda.moneda,
      })),
    });
  });
}

export type ProductoGetDeps<TProducto extends { variantes: Array<{ costo?: unknown }> }> = {
  miembroApi: (req: Request, slug: string) => Promise<{ tienda: { id: string }; rol: StoreRole }>;
  obtenerProducto: (tiendaId: string, id: string) => Promise<TProducto | null>;
};

/** GET /api/app/tiendas/[slug]/productos/[id] → producto con variantes, stock e imágenes. */
export function createProductoGet<TProducto extends { variantes: Array<{ costo?: unknown }> }>(
  deps: ProductoGetDeps<TProducto>,
) {
  return ruta(
    async (req: Request, { params }: { params: Promise<{ slug: string; id: string }> }) => {
      const { slug, id } = await params;
      const { tienda, rol } = await deps.miembroApi(req, slug);
      if (!isUuid(id)) throw new ErrorApi(404, "Producto no encontrado.");
      const producto = await deps.obtenerProducto(tienda.id, id);
      if (!producto) throw new ErrorApi(404, "Producto no encontrado.");
      return json({
        producto: { ...producto, variantes: producto.variantes.map((variante) => redactVariantCost(rol, variante)) },
      });
    },
  );
}

export type VariantMovementsData = {
  variante: VariantStock;
  movimientos: VariantMovement[];
};

export type VariantMovementsGetDeps = {
  miembroApi: (req: Request, slug: string) => Promise<{ tienda: { id: string }; rol: StoreRole }>;
  cargarMovimientos: (tiendaId: string, varianteId: string) => Promise<VariantMovementsData | null>;
};

/** GET → variante con su stock y sus últimos 30 movimientos. */
export function createVariantMovementsGet(deps: VariantMovementsGetDeps) {
  return ruta(
    async (req: Request, { params }: { params: Promise<{ slug: string; id: string }> }) => {
      const { slug, id } = await params;
      const { tienda, rol } = await deps.miembroApi(req, slug);
      if (!isUuid(id)) throw new ErrorApi(404, "Variante no encontrada.");
      const datos = await deps.cargarMovimientos(tienda.id, id);
      if (!datos) throw new ErrorApi(404, "Variante no encontrada.");
      return json(projectVariantMovements(rol, datos.variante, datos.movimientos));
    },
  );
}

export type ResumenData = {
  productos: number;
  stockBajo: number;
  movimientosHoy: number;
  ventasSemana: number;
  bajos: Array<{
    productoId: string;
    varianteId: string;
    producto: string;
    variante: string;
    stock: number;
    minimo: number;
  }>;
};

export type ResumenGetDeps = {
  miembroApi: (req: Request, slug: string) => Promise<{ tienda: { id: string; moneda: string; pais: string }; rol: StoreRole }>;
  cargarResumen: (tiendaId: string, timeZone: string) => Promise<ResumenData>;
};

/** GET /api/app/tiendas/[slug]/resumen → los mismos números que el resumen del panel web. */
export function createResumenGet(deps: ResumenGetDeps) {
  return ruta(
    async (req: Request, { params }: { params: Promise<{ slug: string }> }) => {
      const { slug } = await params;
      const { tienda, rol } = await deps.miembroApi(req, slug);
      const datos = await deps.cargarResumen(tienda.id, getCountryConfig(tienda.pais).timeZone);
      const { ventasSemana, ...resto } = datos;
      return json({ ...resto, ...(canViewFinancials(rol) ? { ventasSemana } : {}), moneda: tienda.moneda });
    },
  );
}
