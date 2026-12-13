import { buscarProductos, buscarTiendas } from "@/lib/directorio";
import { leerFiltros } from "@/lib/directorio-filtros";
import { json, ruta } from "@/lib/api-app";

/** GET /api/app/clasificados?vista=productos|tiendas — directorio público, sin sesión. */
export const GET = ruta(async (req) => {
  const url = new URL(req.url);
  const params = Object.fromEntries(url.searchParams.entries());
  const vista = params.vista === "tiendas" ? "tiendas" : "productos";
  const filtros = leerFiltros(params);
  const resultado = vista === "tiendas" ? await buscarTiendas(filtros) : await buscarProductos(filtros);
  return json({ vista, ...resultado });
});
