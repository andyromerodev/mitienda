/** Pure JSON response helpers for the app API; free of server-only/Next imports so handlers are testable. */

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

export function digestDe(e: unknown): string | null {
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
