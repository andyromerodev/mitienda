import { ejecutarAccion, leerFormulario, miembroApi, ruta } from "@/lib/api-app";
import { guardarVariante } from "@/app/panel/[slug]/productos/acciones";

type Ctx = { params: Promise<{ slug: string; id: string }> };

/** POST → agrega una variante (nombreVariante, sku, codigoBarras, precio, costo, stockMinimo, atributosVariante). */
export const POST = ruta(async (req, { params }: Ctx) => {
  const { slug, id } = await params;
  await miembroApi(req, slug);
  const datos = await leerFormulario(req);
  return ejecutarAccion(() => guardarVariante(slug, id, null, undefined, datos));
});
