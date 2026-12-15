import { json, ruta, usuarioApi } from "@/lib/api-app";
import { productoIdDe, quitarDelCarrito } from "@/lib/listas-cliente";

type Ctx = { params: Promise<Record<string, string>> };

/** DELETE /api/app/carrito/:productoId */
export const DELETE = ruta(async (req, { params }: Ctx) => {
  const usuario = await usuarioApi(req);
  const { productoId } = await params;
  await quitarDelCarrito(usuario.id, productoIdDe(productoId));
  return json({ ok: true });
});
