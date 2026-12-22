export type EstadoAccion = { error?: string; ok?: string } | undefined;

/** Convierte excepciones en un mensaje para mostrar en el formulario. */
export function mensajeDeError(e: unknown): string {
  if (e instanceof Error) {
    // Drizzle wraps the driver error: the Postgres reason is in `cause`.
    const failedQuery = e.message.startsWith("Failed query");
    const msg = failedQuery && e.cause instanceof Error ? e.cause.message : e.message;
    // Errores de Postgres que vale la pena explicar
    if (/unique|duplicate key/i.test(msg)) return "Ya existe un registro con ese valor (nombre, SKU o dirección).";
    if (/row-level security/i.test(msg)) return "No tienes acceso a ese registro.";
    if (failedQuery) {
      console.error(e);
      return "Algo salió mal.";
    }
    return msg;
  }
  return "Algo salió mal.";
}

/** Re-lanza los errores internos de Next (redirect, notFound) para no tragárselos. */
export function esErrorDeNext(e: unknown): boolean {
  return typeof e === "object" && e !== null && "digest" in e && typeof (e as { digest: unknown }).digest === "string" &&
    /^(NEXT_REDIRECT|NEXT_HTTP_ERROR_FALLBACK|NEXT_NOT_FOUND)/.test((e as { digest: string }).digest);
}
