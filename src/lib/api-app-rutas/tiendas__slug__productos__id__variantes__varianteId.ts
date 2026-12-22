import { ejecutarAccion, leerFormulario, miembroApi, ruta } from "@/lib/api-app";
import { guardarVariante } from "@/app/panel/[slug]/productos/acciones";
import { rolesForCatalogWrites } from "@/features/store-membership/domain/write-permissions";

type Ctx = { params: Promise<{ slug: string; id: string; varianteId: string }> };

/** PATCH → edita una variante. `activa` se manda como true/false (o "on"/"off"). */
export const PATCH = ruta(async (req, { params }: Ctx) => {
  const { slug, id, varianteId } = await params;
  await miembroApi(req, slug, rolesForCatalogWrites());
  const datos = await leerFormulario(req);
  return ejecutarAccion(() => guardarVariante(slug, id, varianteId, undefined, datos));
});
