import { conTienda } from "@/db";
import { ejecutarAccion, ErrorApi, json, leerFormulario, miembroApi, ruta } from "@/lib/api-app";
import { listarProductos } from "@/lib/consultas";
import { crearProducto } from "@/app/panel/[slug]/productos/acciones";
import { paginateCatalog } from "@/features/catalog/domain/catalog-delta";
import { parseOffset } from "@/features/products/domain/product-input";
import { rolesForCatalogWrites } from "@/features/store-membership/domain/write-permissions";

type Ctx = { params: Promise<{ slug: string }> };

const PAGE_SIZE = 200;

/** GET /api/app/tiendas/[slug]/productos?q=&desde= → { productos, siguiente } */
export const GET = ruta(async (req, { params }: Ctx) => {
  const { slug } = await params;
  const { tienda } = await miembroApi(req, slug);
  const url = new URL(req.url);
  const q = url.searchParams.get("q")?.trim() || undefined;
  const desde = parseOffset(url.searchParams.get("desde"));
  if (desde === null) throw new ErrorApi(400, "El parámetro desde no es válido.");
  // One extra row tells whether there is another page.
  const filas = await conTienda(tienda.id, (tx) => listarProductos(tx, { q, desde, limite: PAGE_SIZE + 1 }));
  const { items: productos, siguiente } = paginateCatalog(filas, desde, PAGE_SIZE);
  return json({ productos, siguiente });
});

/** POST /api/app/tiendas/[slug]/productos (multipart, mismos campos que el formulario web) → { ok, id } */
export const POST = ruta(async (req, { params }: Ctx) => {
  const { slug } = await params;
  await miembroApi(req, slug, rolesForCatalogWrites());
  const datos = await leerFormulario(req);
  return ejecutarAccion(() => crearProducto(slug, undefined, datos));
});
