import { ErrorApi, json, ruta, usuarioApi } from "@/lib/api-app";
import { sincronizarListas, type EntradaLineaCarrito } from "@/lib/listas-cliente";

/**
 * POST /api/app/sincronizar
 * Explicit sync on login: uploads local favorite ids and cart lines,
 * merges with server state (local-if-newer for cart, union <= 100 for favorites),
 * and returns the merged lists for the client to persist locally.
 */
export const POST = ruta(async (req) => {
  const usuario = await usuarioApi(req);
  const cuerpo: unknown = await req.json().catch(() => null);
  if (!cuerpo || typeof cuerpo !== "object") throw new ErrorApi(400, "Cuerpo inválido.");
  const raw = cuerpo as { favoritos?: unknown; carrito?: unknown };
  const favoritos = Array.isArray(raw.favoritos)
    ? raw.favoritos.filter((id): id is string => typeof id === "string")
    : [];
  const carrito: EntradaLineaCarrito[] = [];
  if (Array.isArray(raw.carrito)) {
    for (const item of raw.carrito) {
      if (!item || typeof item !== "object") continue;
      const entry = item as { productoId?: unknown; cantidad?: unknown; updatedAt?: unknown };
      if (typeof entry.productoId !== "string" || typeof entry.cantidad !== "number") continue;
      carrito.push({
        productoId: entry.productoId,
        cantidad: entry.cantidad,
        updatedAt:
          typeof entry.updatedAt === "string" || typeof entry.updatedAt === "number" ? entry.updatedAt : undefined,
      });
    }
  }
  const resultado = await sincronizarListas(usuario.id, { favoritos, carrito });
  return json(resultado);
});
