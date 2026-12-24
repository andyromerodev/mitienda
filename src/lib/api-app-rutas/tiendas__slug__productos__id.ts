import { conTienda } from "@/db";
import { ejecutarAccion, leerFormulario, miembroApi } from "@/lib/api-app";
import { obtenerProducto } from "@/lib/consultas";
import { actualizarProducto, eliminarProducto } from "@/app/panel/[slug]/productos/acciones";
import { createProductRoute } from "@/features/products/application/product-route";
import { createProductoGet } from "@/features/store-membership/application/app-api-handlers";
import { rolesForCatalogWrites } from "@/features/store-membership/domain/write-permissions";

type Params = { slug: string; id: string };

/** GET /api/app/tiendas/[slug]/productos/[id] → producto con variantes, stock e imágenes. */
export const GET = createProductoGet({
  miembroApi,
  obtenerProducto: (tiendaId, id) => conTienda(tiendaId, (tx) => obtenerProducto(tx, { id })),
});

/** PATCH → actualizarProducto (nombre, descripcion, marca, categoria, atributos, publicado). */
export const PATCH = createProductRoute<Params>({ miembroApi, roles: rolesForCatalogWrites() }, async (req, { slug, id }) => {
  const datos = await leerFormulario(req);
  return ejecutarAccion(() => actualizarProducto(slug, id, undefined, datos));
});

/** DELETE → eliminarProducto (solo dueño). */
export const DELETE = createProductRoute<Params>({ miembroApi, roles: ["dueno"] }, async (_req, { slug, id }) =>
  ejecutarAccion(() => eliminarProducto(slug, id, undefined)),
);
