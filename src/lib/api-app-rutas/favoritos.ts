import { json, ruta, usuarioApi, usuarioApiOpcional } from "@/lib/api-app";
import { agregarFavorito, idsFavoritos, productoIdDe, sincronizarFavoritos } from "@/lib/listas-cliente";

/** GET /api/app/favoritos → devuelve los favoritos del servidor si hay sesión; sin sesión no rechaza. */
export const GET = ruta(async (req) => {
  const usuario = await usuarioApiOpcional(req);
  if (!usuario) return json({ ids: [], sincronizado: false });
  return json({ ids: await idsFavoritos(usuario.id), sincronizado: true });
});

/** POST /api/app/favoritos → sincroniza `{ ids }` o agrega `{ productoId }` cuando hay sesión explícita. */
export const POST = ruta(async (req) => {
  const usuario = await usuarioApi(req);
  const cuerpo: unknown = await req.json().catch(() => null);
  if (cuerpo && typeof cuerpo === "object" && Array.isArray((cuerpo as { ids?: unknown }).ids)) {
    const ids = (cuerpo as { ids: unknown[] }).ids.filter((id): id is string => typeof id === "string");
    return json({ ids: await sincronizarFavoritos(usuario.id, ids), sincronizado: true });
  }
  const productoId = productoIdDe(
    cuerpo && typeof cuerpo === "object" ? (cuerpo as { productoId?: unknown }).productoId : null,
  );
  const resultado = await agregarFavorito(usuario.id, productoId);
  return json({ ids: resultado.ids }, resultado.added ? 201 : 200);
});
