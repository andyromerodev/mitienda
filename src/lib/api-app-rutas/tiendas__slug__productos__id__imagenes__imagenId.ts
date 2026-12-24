import { ejecutarAccion, miembroApi } from "@/lib/api-app";
import { borrarImagen } from "@/app/panel/[slug]/productos/acciones";
import { createProductRoute } from "@/features/products/application/product-route";
import { rolesForCatalogWrites } from "@/features/store-membership/domain/write-permissions";

type Params = { slug: string; id: string; imagenId: string };

/** DELETE → borra una imagen del producto. */
export const DELETE = createProductRoute<Params>(
  { miembroApi, roles: rolesForCatalogWrites() },
  async (_req, { slug, id, imagenId }) => ejecutarAccion(() => borrarImagen(slug, id, imagenId, undefined)),
);
