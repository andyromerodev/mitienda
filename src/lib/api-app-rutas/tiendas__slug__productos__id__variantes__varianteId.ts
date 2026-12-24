import { ejecutarAccion, leerFormulario, miembroApi } from "@/lib/api-app";
import { guardarVariante } from "@/app/panel/[slug]/productos/acciones";
import { createProductRoute } from "@/features/products/application/product-route";
import { rolesForCatalogWrites } from "@/features/store-membership/domain/write-permissions";

type Params = { slug: string; id: string; varianteId: string };

/** PATCH → edita una variante. `activa` se manda como true/false (o "on"/"off"). */
export const PATCH = createProductRoute<Params>(
  { miembroApi, roles: rolesForCatalogWrites() },
  async (req, { slug, id, varianteId }) => {
    const datos = await leerFormulario(req);
    return ejecutarAccion(() => guardarVariante(slug, id, varianteId, undefined, datos));
  },
);
