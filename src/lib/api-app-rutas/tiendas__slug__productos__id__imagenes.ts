import { ejecutarAccion, leerFormulario, miembroApi, ruta } from "@/lib/api-app";
import { subirImagenes } from "@/app/panel/[slug]/productos/acciones";
import { rolesForCatalogWrites } from "@/features/store-membership/domain/write-permissions";

type Ctx = { params: Promise<{ slug: string; id: string }> };

/** POST multipart con uno o más campos `imagenes`. */
export const POST = ruta(async (req, { params }: Ctx) => {
  const { slug, id } = await params;
  await miembroApi(req, slug, rolesForCatalogWrites());
  const datos = await leerFormulario(req);
  return ejecutarAccion(() => subirImagenes(slug, id, undefined, datos));
});
