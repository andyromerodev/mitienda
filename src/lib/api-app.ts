import "server-only";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getAuth } from "@/lib/auth";
import type { EstadoAccion } from "@/lib/acciones";
import type { Rol, Tienda } from "@/db/schema";
import { isPanelAccessible } from "@/features/store-approval/domain/store-approval";

/**
 * Utilidades de la API JSON para la app móvil (/api/app/*).
 * La app manda la cookie de sesión de Better Auth; aquí no se usa redirect()
 * ni notFound(): todo error sale como JSON `{ error }` con su código HTTP.
 */

export class ErrorApi extends Error {
  constructor(
    public estado: number,
    message: string,
  ) {
    super(message);
  }
}

export const json = (datos: unknown, estado = 200) =>
  Response.json(datos, { status: estado, headers: { "cache-control": "no-store" } });

export const errorJson = (estado: number, mensaje: string) => json({ error: mensaje }, estado);

export async function usuarioApiOpcional(req: Request) {
  const sesion = await getAuth().api.getSession({ headers: req.headers });
  return sesion?.user ?? null;
}

export async function usuarioApi(req: Request) {
  const usuario = await usuarioApiOpcional(req);
  if (!usuario) throw new ErrorApi(401, "Inicia sesión para continuar.");
  return usuario;
}

export type ContextoApi = {
  usuario: Awaited<ReturnType<typeof usuarioApi>>;
  tienda: Tienda;
  rol: Rol;
};

/** Sesión + membresía en la tienda `slug` (404 si no es miembro) + rol (403). */
export async function miembroApi(req: Request, slug: string, roles?: Rol[]): Promise<ContextoApi> {
  const usuario = await usuarioApi(req);
  const [fila] = await db()
    .select({ tienda: schema.tiendas, rol: schema.miembros.rol })
    .from(schema.miembros)
    .innerJoin(schema.tiendas, eq(schema.tiendas.id, schema.miembros.tiendaId))
    .where(and(eq(schema.tiendas.slug, slug), eq(schema.miembros.usuarioId, usuario.id)))
    .limit(1);
  if (!fila) throw new ErrorApi(404, "Tienda no encontrada.");
  if (!isPanelAccessible(fila.tienda.estado)) {
    throw new ErrorApi(403, "Tu tienda está pendiente de aprobación.");
  }
  if (roles && !roles.includes(fila.rol)) throw new ErrorApi(403, "No tienes permiso para esta acción.");
  return { usuario, tienda: fila.tienda, rol: fila.rol };
}

/** Envuelve un handler: convierte ErrorApi y errores de Next en respuestas JSON. */
export function ruta<C>(fn: (req: Request, ctx: C) => Promise<Response>) {
  return async (req: Request, ctx: C): Promise<Response> => {
    try {
      return await fn(req, ctx);
    } catch (e) {
      return respuestaDeError(e);
    }
  };
}

function digestDe(e: unknown): string | null {
  return typeof e === "object" && e !== null && "digest" in e && typeof (e as { digest: unknown }).digest === "string"
    ? (e as { digest: string }).digest
    : null;
}

function respuestaDeError(e: unknown): Response {
  if (e instanceof ErrorApi) return errorJson(e.estado, e.message);
  const digest = digestDe(e);
  if (digest?.startsWith("NEXT_HTTP_ERROR_FALLBACK;404") || digest === "NEXT_NOT_FOUND") return errorJson(404, "No encontrado.");
  if (digest?.startsWith("NEXT_REDIRECT")) return errorJson(401, "Inicia sesión para continuar.");
  console.error("[api/app]", e);
  return errorJson(500, "Algo salió mal en el servidor.");
}

/**
 * Ejecuta una Server Action del panel y traduce su resultado:
 * - `{ error }` → 400
 * - redirect() de éxito → `{ ok: true, id }` con el último segmento de la URL
 *   (si la URL apunta a un producto) o sin id.
 * - permiso denegado (throw de requireMiembro) → 403
 */
export async function ejecutarAccion(accion: () => Promise<EstadoAccion>): Promise<Response> {
  try {
    const r = await accion();
    if (r?.error) return errorJson(/permiso/i.test(r.error) ? 403 : 400, r.error);
    return json({ ok: true, mensaje: r?.ok ?? null });
  } catch (e) {
    const digest = digestDe(e);
    if (digest?.startsWith("NEXT_REDIRECT")) {
      // Formato: NEXT_REDIRECT;<tipo>;<url>;<estado>;
      const url = digest.split(";")[2] ?? "";
      if (url === "/ingresar") return errorJson(401, "Inicia sesión para continuar.");
      const m = url.match(/\/productos\/([0-9a-f-]{36})$/i);
      return json({ ok: true, id: m?.[1] ?? null });
    }
    if (e instanceof Error && /permiso/i.test(e.message)) return errorJson(403, e.message);
    throw e;
  }
}

/** Lee el cuerpo como FormData, aceptando multipart, urlencoded o JSON plano. */
export async function leerFormulario(req: Request): Promise<FormData> {
  const tipo = req.headers.get("content-type") ?? "";
  if (tipo.includes("multipart/form-data") || tipo.includes("application/x-www-form-urlencoded")) return req.formData();
  const datos = new FormData();
  const texto = await req.text();
  if (!texto) return datos;
  let cuerpo: unknown;
  try {
    cuerpo = JSON.parse(texto);
  } catch {
    throw new ErrorApi(400, "El cuerpo no es JSON válido.");
  }
  if (cuerpo && typeof cuerpo === "object") {
    for (const [k, v] of Object.entries(cuerpo)) {
      if (v == null) continue;
      if (Array.isArray(v)) v.forEach((x) => datos.append(k, String(x)));
      else datos.append(k, typeof v === "boolean" ? (v ? "on" : "off") : String(v));
    }
  }
  return datos;
}
