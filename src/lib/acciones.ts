export type EstadoAccion = { error?: string; ok?: string } | undefined;

/** Convierte excepciones en un mensaje para mostrar en el formulario. */
export function mensajeDeError(e: unknown): string {
  if (e instanceof Error) {
    // Errores de Postgres que vale la pena explicar
    const msg = e.message;
    if (/unique|duplicate key/i.test(msg)) return "Ya existe un registro con ese valor (nombre, SKU o dirección).";
    if (/row-level security/i.test(msg)) return "No tienes acceso a ese registro.";
    return msg;
  }
  return "Algo salió mal.";
}

/** Re-lanza los errores internos de Next (redirect, notFound) para no tragárselos. */
export function esErrorDeNext(e: unknown): boolean {
  return typeof e === "object" && e !== null && "digest" in e && typeof (e as { digest: unknown }).digest === "string" &&
    /^(NEXT_REDIRECT|NEXT_HTTP_ERROR_FALLBACK|NEXT_NOT_FOUND)/.test((e as { digest: string }).digest);
}
