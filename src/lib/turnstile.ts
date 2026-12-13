import "server-only";

/** Claves de prueba de Cloudflare: siempre aprueban. Solo para desarrollo. */
const SECRETO_PRUEBA = "1x0000000000000000000000000000000AA";

export const CAMPO_TURNSTILE = "cf-turnstile-response";

/**
 * Clave secreta de Turnstile. En producción, si falta, devuelve undefined y
 * las verificaciones fallan cerradas (no se crean cuentas ni tiendas).
 */
export function secretoTurnstile(): string | undefined {
  const secreto = process.env.TURNSTILE_SECRET_KEY;
  if (secreto) return secreto;
  return process.env.NODE_ENV === "production" ? undefined : SECRETO_PRUEBA;
}

/** Verifica el token del widget contra Cloudflare. Falla cerrado. */
export async function verificarTurnstile(token: FormDataEntryValue | null, ip?: string | null): Promise<boolean> {
  const secreto = secretoTurnstile();
  if (!secreto) return false;
  if (typeof token !== "string" || token.length === 0 || token.length > 2048) return false;
  const cuerpo = new FormData();
  cuerpo.append("secret", secreto);
  cuerpo.append("response", token);
  if (ip) cuerpo.append("remoteip", ip);
  try {
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: cuerpo,
      signal: AbortSignal.timeout(10_000),
    });
    const datos = (await r.json()) as { success?: boolean };
    return datos.success === true;
  } catch {
    return false;
  }
}
