import { normalizeEmail } from "./client-auth";

/** Extracts the client IP from Cloudflare headers, falling back to `sin-ip`. */
export function clientIpFromHeaders(headers: Headers): string {
  return headers.get("cf-connecting-ip")?.trim() || "sin-ip";
}

/** Builds rate-limit keys for login attempts by IP and normalized email. */
export function loginRateLimitKeys(ip: string, email: string): string[] {
  return [`ingreso:ip:${ip}`, `ingreso:email:${normalizeEmail(email)}`];
}

/** Builds rate-limit keys for signup attempts by IP and normalized email. */
export function signupRateLimitKeys(ip: string, email: string): string[] {
  return [`registro:ip:${ip}`, `registro:email:${normalizeEmail(email)}`];
}
