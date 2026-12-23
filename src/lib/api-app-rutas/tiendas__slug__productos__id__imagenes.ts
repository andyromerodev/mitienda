import { ejecutarAccion, leerFormulario, miembroApi } from "@/lib/api-app";
import { subirImagenes } from "@/app/panel/[slug]/productos/acciones";
import { createProductRoute } from "@/features/products/application/product-route";
import { rolesForCatalogWrites } from "@/features/store-membership/domain/write-permissions";

type Params = { slug: string; id: string };

/** POST multipart con uno o más campos `imagenes`. */
export const POST = createProductRoute<Params>({ miembroApi, roles: rolesForCatalogWrites() }, async (req, { slug, id }) => {
  const datos = await leerFormulario(req);
  return ejecutarAccion(() => subirImagenes(slug, id, undefined, datos));
});
