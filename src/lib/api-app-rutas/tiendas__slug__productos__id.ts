import { conTienda } from "@/db";
import { ErrorApi, ejecutarAccion, json, leerFormulario, miembroApi, ruta } from "@/lib/api-app";
import { obtenerProducto } from "@/lib/consultas";
import { actualizarProducto, eliminarProducto } from "@/app/panel/[slug]/productos/acciones";
import { redactVariantCost } from "@/features/store-membership/domain/cost-visibility";

type Ctx = { params: Promise<{ slug: string; id: string }> };

const UUID = /^[0-9a-f-]{36}$/i;

/** GET /api/app/tiendas/[slug]/productos/[id] → producto con variantes, stock e imágenes. */
export const GET = ruta(async (req, { params }: Ctx) => {
  const { slug, id } = await params;
  const { tienda, rol } = await miembroApi(req, slug);
  if (!UUID.test(id)) throw new ErrorApi(404, "Producto no encontrado.");
  const producto = await conTienda(tienda.id, (tx) => obtenerProducto(tx, { id }));
  if (!producto) throw new ErrorApi(404, "Producto no encontrado.");
  return json({
    producto: { ...producto, variantes: producto.variantes.map((variante) => redactVariantCost(rol, variante)) },
  });
});

/** PATCH → actualizarProducto (nombre, descripcion, marca, categoria, atributos, publicado). */
export const PATCH = ruta(async (req, { params }: Ctx) => {
  const { slug, id } = await params;
  await miembroApi(req, slug);
  const datos = await leerFormulario(req);
  return ejecutarAccion(() => actualizarProducto(slug, id, undefined, datos));
});

/** DELETE → eliminarProducto (solo dueño). */
export const DELETE = ruta(async (req, { params }: Ctx) => {
  const { slug, id } = await params;
  await miembroApi(req, slug, ["dueno"]);
  return ejecutarAccion(() => eliminarProducto(slug, id, undefined));
});
