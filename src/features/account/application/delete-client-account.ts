import type { IAccountDeletionGateway, IAuthRateLimiter } from "./ports";
import { checkClientLoginRateLimit } from "./rate-limit-client-auth";

export const STORE_ADMIN_DELETE_BLOCKED_MESSAGE =
  "Tu cuenta administra una tienda. Escríbenos para eliminarla.";
export const INVALID_PASSWORD_MESSAGE = "Contraseña incorrecta.";

export type DeleteClientAccountInput = {
  user: { id: string; email: string };
  password: string;
  ip: string;
  headers: Headers;
  rateLimiter: IAuthRateLimiter;
  gateway: IAccountDeletionGateway;
};

export type DeleteClientAccountResult =
  | { ok: true; status: 200; cookieSource?: Response }
  | { ok: false; status: 400 | 409 | 429; error: string };

export async function deleteClientAccount(
  input: DeleteClientAccountInput,
): Promise<DeleteClientAccountResult> {
  const limit = await checkClientLoginRateLimit(input.rateLimiter, input.ip, input.user.email);
  if (!limit.allowed) {
    return { ok: false, status: limit.status, error: limit.error };
  }

  if (await input.gateway.hasStoreMembership(input.user.id)) {
    return { ok: false, status: 409, error: STORE_ADMIN_DELETE_BLOCKED_MESSAGE };
  }

  const valid = await input.gateway.verifyPassword(input.user.email, input.password, input.headers);
  if (!valid) {
    return { ok: false, status: 400, error: INVALID_PASSWORD_MESSAGE };
  }

  const cookieSource = await input.gateway.deleteUserAndClearSession(input.user.id, input.headers);
  return { ok: true, status: 200, cookieSource };
}
