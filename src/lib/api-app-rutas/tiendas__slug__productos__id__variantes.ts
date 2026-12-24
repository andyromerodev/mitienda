import { ejecutarAccion, leerFormulario, miembroApi } from "@/lib/api-app";
import { guardarVariante } from "@/app/panel/[slug]/productos/acciones";
import { withClientId } from "@/features/products/application/create-once";
import { createProductRoute } from "@/features/products/application/product-route";
import { rolesForCatalogWrites } from "@/features/store-membership/domain/write-permissions";

type Params = { slug: string; id: string };

/** POST → agrega una variante (nombreVariante, sku, codigoBarras, precio, costo, stockMinimo, atributosVariante, clientId). */
export const POST = createProductRoute<Params>({ miembroApi, roles: rolesForCatalogWrites() }, async (req, { slug, id }) => {
  const datos = await leerFormulario(req);
  const response = await ejecutarAccion(() => guardarVariante(slug, id, null, undefined, datos));
  return withClientId(response, datos.get("clientId"));
});
