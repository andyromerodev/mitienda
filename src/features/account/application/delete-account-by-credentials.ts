import { normalizeEmail } from "../domain/client-auth";
import { STORE_ADMIN_DELETE_BLOCKED_MESSAGE } from "./delete-client-account";
import type { IAccountDeletionGateway, IAuthRateLimiter } from "./ports";
import { checkClientLoginRateLimit } from "./rate-limit-client-auth";

export const INVALID_CREDENTIALS_MESSAGE = "Correo o contraseña incorrectos.";

export type DeleteAccountByCredentialsInput = {
  email: string;
  password: string;
  ip: string;
  headers: Headers;
  rateLimiter: IAuthRateLimiter;
  gateway: IAccountDeletionGateway;
};

export type DeleteAccountByCredentialsResult =
  | { ok: true; status: 200; cookieSource?: Response }
  | { ok: false; status: 400 | 409 | 429; error: string };

export async function deleteAccountByCredentials(
  input: DeleteAccountByCredentialsInput,
): Promise<DeleteAccountByCredentialsResult> {
  const email = normalizeEmail(input.email);
  const limit = await checkClientLoginRateLimit(input.rateLimiter, input.ip, email);
  if (!limit.allowed) {
    return { ok: false, status: limit.status, error: limit.error };
  }

  const auth = email && input.password
    ? await input.gateway.authenticate(email, input.password, input.headers)
    : null;
  if (!auth) {
    return { ok: false, status: 400, error: INVALID_CREDENTIALS_MESSAGE };
  }

  if (await input.gateway.hasStoreMembership(auth.userId)) {
    await input.gateway.clearSession(input.headers, auth.sessionToken);
    return { ok: false, status: 409, error: STORE_ADMIN_DELETE_BLOCKED_MESSAGE };
  }

  const cookieSource = await input.gateway.deleteUserAndClearSession(auth.userId, input.headers);
  return { ok: true, status: 200, cookieSource };
}
