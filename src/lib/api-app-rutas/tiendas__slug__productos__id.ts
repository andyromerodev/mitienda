import { conTienda } from "@/db";
import { ejecutarAccion, leerFormulario, miembroApi, ruta } from "@/lib/api-app";
import { obtenerProducto } from "@/lib/consultas";
import { actualizarProducto, eliminarProducto } from "@/app/panel/[slug]/productos/acciones";
import { createProductoGet } from "@/features/store-membership/application/app-api-handlers";
import { rolesForCatalogWrites } from "@/features/store-membership/domain/write-permissions";

type Ctx = { params: Promise<{ slug: string; id: string }> };

/** GET /api/app/tiendas/[slug]/productos/[id] → producto con variantes, stock e imágenes. */
export const GET = createProductoGet({
  miembroApi,
  obtenerProducto: (tiendaId, id) => conTienda(tiendaId, (tx) => obtenerProducto(tx, { id })),
});

/** PATCH → actualizarProducto (nombre, descripcion, marca, categoria, atributos, publicado). */
export const PATCH = ruta(async (req, { params }: Ctx) => {
  const { slug, id } = await params;
  await miembroApi(req, slug, rolesForCatalogWrites());
  const datos = await leerFormulario(req);
  return ejecutarAccion(() => actualizarProducto(slug, id, undefined, datos));
});

/** DELETE → eliminarProducto (solo dueño). */
export const DELETE = ruta(async (req, { params }: Ctx) => {
  const { slug, id } = await params;
  await miembroApi(req, slug, ["dueno"]);
  return ejecutarAccion(() => eliminarProducto(slug, id, undefined));
});
