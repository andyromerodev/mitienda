import { ejecutarAccion, leerFormulario, miembroApi, ruta } from "@/lib/api-app";
import { subirImagenes } from "@/app/panel/[slug]/productos/acciones";

type Ctx = { params: Promise<{ slug: string; id: string }> };

/** POST multipart con uno o más campos `imagenes`. */
export const POST = ruta(async (req, { params }: Ctx) => {
  const { slug, id } = await params;
  await miembroApi(req, slug);
  const datos = await leerFormulario(req);
  return ejecutarAccion(() => subirImagenes(slug, id, undefined, datos));
});
