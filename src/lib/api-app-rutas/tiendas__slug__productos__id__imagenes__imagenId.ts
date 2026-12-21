import { ejecutarAccion, miembroApi, ruta } from "@/lib/api-app";
import { borrarImagen } from "@/app/panel/[slug]/productos/acciones";
import { rolesForCatalogWrites } from "@/features/store-membership/domain/write-permissions";

type Ctx = { params: Promise<{ slug: string; id: string; imagenId: string }> };

/** DELETE → borra una imagen del producto. */
export const DELETE = ruta(async (req, { params }: Ctx) => {
  const { slug, id, imagenId } = await params;
  await miembroApi(req, slug, rolesForCatalogWrites());
  return ejecutarAccion(() => borrarImagen(slug, id, imagenId, undefined));
});
