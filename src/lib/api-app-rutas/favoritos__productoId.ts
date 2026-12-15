import { json, ruta, usuarioApi } from "@/lib/api-app";
import { productoIdDe, quitarFavorito } from "@/lib/listas-cliente";

type Ctx = { params: Promise<Record<string, string>> };

/** DELETE /api/app/favoritos/:productoId */
export const DELETE = ruta(async (req, { params }: Ctx) => {
  const usuario = await usuarioApi(req);
  const { productoId } = await params;
  await quitarFavorito(usuario.id, productoIdDe(productoId));
  return json({ ok: true });
});
