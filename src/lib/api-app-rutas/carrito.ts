import { ErrorApi, json, ruta, usuarioApi, usuarioApiOpcional } from "@/lib/api-app";
import {
  fijarCantidad,
  lineasCarrito,
  productoIdDe,
  sincronizarCarrito,
  sumarAlCarrito,
  type EntradaLineaCarrito,
} from "@/lib/listas-cliente";

function cuerpoDe(valor: unknown): { productoId: string; cantidad: number } {
  if (!valor || typeof valor !== "object") throw new ErrorApi(400, "Cuerpo inválido.");
  const datos = valor as { productoId?: unknown; cantidad?: unknown };
  const cantidad = datos.cantidad === undefined ? 1 : datos.cantidad;
  if (typeof cantidad !== "number" || !Number.isInteger(cantidad)) throw new ErrorApi(400, "Cantidad inválida.");
  return { productoId: productoIdDe(datos.productoId), cantidad };
}

function lineasDe(valor: unknown[]): EntradaLineaCarrito[] {
  const resultado: EntradaLineaCarrito[] = [];
  for (const item of valor) {
    if (!item || typeof item !== "object") continue;
    const raw = item as { productoId?: unknown; cantidad?: unknown; updatedAt?: unknown };
    if (typeof raw.productoId !== "string" || typeof raw.cantidad !== "number") continue;
    resultado.push({
      productoId: raw.productoId,
      cantidad: raw.cantidad,
      updatedAt: typeof raw.updatedAt === "string" || typeof raw.updatedAt === "number" ? raw.updatedAt : undefined,
    });
  }
  return resultado;
}

/** GET /api/app/carrito → devuelve líneas del servidor si hay sesión; sin sesión no rechaza. */
export const GET = ruta(async (req) => {
  const usuario = await usuarioApiOpcional(req);
  if (!usuario) return json({ lineas: [], sincronizado: false });
  return json({ lineas: await lineasCarrito(usuario.id), sincronizado: true });
});

/** POST /api/app/carrito → sincroniza `{ lineas }` o suma `{ productoId, cantidad? }` con sesión. */
export const POST = ruta(async (req) => {
  const usuario = await usuarioApi(req);
  const cuerpo: unknown = await req.json().catch(() => null);
  if (cuerpo && typeof cuerpo === "object" && Array.isArray((cuerpo as { lineas?: unknown }).lineas)) {
    const lineas = lineasDe((cuerpo as { lineas: unknown[] }).lineas);
    return json({ lineas: await sincronizarCarrito(usuario.id, lineas), sincronizado: true });
  }
  const { productoId, cantidad } = cuerpoDe(cuerpo);
  const guardada = await sumarAlCarrito(usuario.id, productoId, cantidad);
  return json({ productoId, cantidad: guardada }, 201);
});

/** PATCH /api/app/carrito { productoId, cantidad } deja la cantidad exacta. */
export const PATCH = ruta(async (req) => {
  const usuario = await usuarioApi(req);
  const { productoId, cantidad } = cuerpoDe(await req.json().catch(() => null));
  const guardada = await fijarCantidad(usuario.id, productoId, cantidad);
  return json({ productoId, cantidad: guardada });
});
