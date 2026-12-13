import { conTienda } from "@/db";
import { json, miembroApi, ruta } from "@/lib/api-app";
import { listarCategorias } from "@/lib/consultas";

type Ctx = { params: Promise<{ slug: string }> };

/** GET /api/app/tiendas/[slug]/categorias */
export const GET = ruta(async (req, { params }: Ctx) => {
  const { slug } = await params;
  const { tienda } = await miembroApi(req, slug);
  const categorias = await conTienda(tienda.id, (tx) => listarCategorias(tx));
  return json({ categorias: categorias.map((c) => ({ id: c.id, nombre: c.nombre, slug: c.slug })) });
});
