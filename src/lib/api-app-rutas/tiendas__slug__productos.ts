import { conTienda } from "@/db";
import { ejecutarAccion, json, leerFormulario, miembroApi, ruta } from "@/lib/api-app";
import { listarProductos } from "@/lib/consultas";
import { crearProducto } from "@/app/panel/[slug]/productos/acciones";
import { rolesForCatalogWrites } from "@/features/store-membership/domain/write-permissions";

type Ctx = { params: Promise<{ slug: string }> };

/** GET /api/app/tiendas/[slug]/productos?q= */
export const GET = ruta(async (req, { params }: Ctx) => {
  const { slug } = await params;
  const { tienda } = await miembroApi(req, slug);
  const q = new URL(req.url).searchParams.get("q")?.trim() || undefined;
  const productos = await conTienda(tienda.id, (tx) => listarProductos(tx, { q }));
  return json({ productos });
});

/** POST /api/app/tiendas/[slug]/productos (multipart, mismos campos que el formulario web) → { ok, id } */
export const POST = ruta(async (req, { params }: Ctx) => {
  const { slug } = await params;
  await miembroApi(req, slug, rolesForCatalogWrites());
  const datos = await leerFormulario(req);
  return ejecutarAccion(() => crearProducto(slug, undefined, datos));
});
