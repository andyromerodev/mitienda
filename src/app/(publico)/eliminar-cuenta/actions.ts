"use server";

import { headers } from "next/headers";
import { deleteAccountByCredentials } from "@/features/account/application/delete-account-by-credentials";
import { clientIpFromHeaders } from "@/features/account/domain/auth-rate-limit";
import { betterAuthAccountDeletionGateway } from "@/features/account/infrastructure/better-auth-account-deletion";
import { cloudflareAuthRateLimiter } from "@/features/account/infrastructure/cloudflare-auth-rate-limiter";

export type DeleteAccountFormState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "success"; message: string };

/** Server Action for self-service account deletion using email and password. */
export async function requestAccountDeletion(
  _prevState: DeleteAccountFormState,
  formData: FormData,
): Promise<DeleteAccountFormState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirmed = formData.get("confirm") === "on";

  if (!confirmed) {
    return { status: "error", message: "Marca la casilla para confirmar que entiendes que no se puede deshacer." };
  }

  const reqHeaders = await headers();
  const result = await deleteAccountByCredentials({
    email,
    password,
    ip: clientIpFromHeaders(reqHeaders),
    headers: reqHeaders,
    rateLimiter: cloudflareAuthRateLimiter,
    gateway: betterAuthAccountDeletionGateway,
  });

  if (!result.ok) {
    return { status: "error", message: result.error };
  }

  return {
    status: "success",
    message: "Tu cuenta, sesiones, favoritos y carrito sincronizados fueron eliminados.",
  };
}
