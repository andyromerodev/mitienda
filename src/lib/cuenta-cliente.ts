import "server-only";
import { APIError } from "better-auth/api";
import { getAuth } from "@/lib/auth";
import {
  FORGOT_PASSWORD_NEUTRAL_MESSAGE,
  parseDeleteAccountInput,
  parseForgotPasswordInput,
  parseLoginInput,
  parseSignupInput,
  translateAuthError,
} from "@/features/account/domain/client-auth";
import { clientIpFromHeaders } from "@/features/account/domain/auth-rate-limit";
import { deleteClientAccount } from "@/features/account/application/delete-client-account";
import {
  checkClientLoginRateLimit,
  checkClientSignupRateLimit,
} from "@/features/account/application/rate-limit-client-auth";
import { betterAuthAccountDeletionGateway } from "@/features/account/infrastructure/better-auth-account-deletion";
import { cloudflareAuthRateLimiter } from "@/features/account/infrastructure/cloudflare-auth-rate-limiter";
import { ErrorApi, usuarioApi } from "@/lib/api-app";

type AuthUserPayload = {
  id: string;
  name: string;
  email: string;
};

function jsonWithCookies(data: unknown, status: number, source?: Response): Response {
  const headers = new Headers({
    "content-type": "application/json",
    "cache-control": "no-store",
  });
  if (source) {
    const cookies =
      typeof source.headers.getSetCookie === "function"
        ? source.headers.getSetCookie()
        : source.headers.get("set-cookie")
          ? [source.headers.get("set-cookie")!]
          : [];
    for (const cookie of cookies) {
      headers.append("set-cookie", cookie);
    }
  }
  return new Response(JSON.stringify(data), { status, headers });
}

function extractUser(payload: unknown): AuthUserPayload | null {
  if (!payload || typeof payload !== "object") return null;
  const user = (payload as { user?: unknown }).user;
  if (!user || typeof user !== "object") return null;
  const u = user as { id?: unknown; name?: unknown; email?: unknown };
  if (typeof u.id !== "string" || typeof u.email !== "string") return null;
  return {
    id: u.id,
    name: typeof u.name === "string" ? u.name : "",
    email: u.email,
  };
}

function mapBetterAuthError(error: unknown): Response {
  if (error instanceof APIError) {
    const body = error.body as { code?: string } | undefined;
    const translated = translateAuthError(body?.code, error.statusCode);
    return jsonWithCookies({ error: translated.message }, translated.status);
  }
  throw error;
}

async function handleAuthResponse(res: Response, successStatus: number): Promise<Response> {
  const payload: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const code = payload && typeof payload === "object" ? (payload as { code?: string }).code : undefined;
    const translated = translateAuthError(code, res.status);
    return jsonWithCookies({ error: translated.message }, translated.status);
  }
  const user = extractUser(payload);
  return jsonWithCookies({ user }, successStatus, res);
}

export async function registrarCuentaCliente(req: Request): Promise<Response> {
  const parsed = parseSignupInput(await req.json().catch(() => null));
  if (!parsed.ok) throw new ErrorApi(400, parsed.error);
  const limit = await checkClientSignupRateLimit(
    cloudflareAuthRateLimiter,
    clientIpFromHeaders(req.headers),
    parsed.value.email,
  );
  if (!limit.allowed) {
    return jsonWithCookies({ error: limit.error }, limit.status);
  }
  try {
    const res = await getAuth().api.signUpEmail({
      body: {
        name: parsed.value.name,
        email: parsed.value.email,
        password: parsed.value.password,
      },
      headers: req.headers,
      asResponse: true,
    });
    return await handleAuthResponse(res, 201);
  } catch (error) {
    return mapBetterAuthError(error);
  }
}

export async function ingresarCuentaCliente(req: Request): Promise<Response> {
  const parsed = parseLoginInput(await req.json().catch(() => null));
  if (!parsed.ok) throw new ErrorApi(400, parsed.error);
  const limit = await checkClientLoginRateLimit(
    cloudflareAuthRateLimiter,
    clientIpFromHeaders(req.headers),
    parsed.value.email,
  );
  if (!limit.allowed) {
    return jsonWithCookies({ error: limit.error }, limit.status);
  }
  try {
    const res = await getAuth().api.signInEmail({
      body: {
        email: parsed.value.email,
        password: parsed.value.password,
      },
      headers: req.headers,
      asResponse: true,
    });
    return await handleAuthResponse(res, 200);
  } catch (error) {
    return mapBetterAuthError(error);
  }
}

export async function salirCuentaCliente(req: Request): Promise<Response> {
  try {
    const res = await getAuth().api.signOut({
      headers: req.headers,
      asResponse: true,
    });
    return jsonWithCookies({ ok: true }, 200, res);
  } catch {
    return jsonWithCookies({ ok: true }, 200);
  }
}

export async function solicitarRestablecerCuentaCliente(req: Request): Promise<Response> {
  const parsed = parseForgotPasswordInput(await req.json().catch(() => null));
  if (!parsed.ok) throw new ErrorApi(400, parsed.error);
  try {
    const res = await getAuth().api.requestPasswordReset({
      body: {
        email: parsed.value.email,
        redirectTo: "/restablecer-contrasena",
      },
      headers: req.headers,
      asResponse: true,
    });
    if (res.status === 429) {
      const translated = translateAuthError("TOO_MANY_REQUESTS", 429);
      return jsonWithCookies({ error: translated.message }, 429);
    }
    return jsonWithCookies({ ok: true, mensaje: FORGOT_PASSWORD_NEUTRAL_MESSAGE }, 200);
  } catch (error) {
    if (error instanceof APIError && error.statusCode === 429) {
      const translated = translateAuthError("TOO_MANY_REQUESTS", 429);
      return jsonWithCookies({ error: translated.message }, 429);
    }
    // Never reveal whether the email exists.
    return jsonWithCookies({ ok: true, mensaje: FORGOT_PASSWORD_NEUTRAL_MESSAGE }, 200);
  }
}

export async function eliminarCuentaCliente(req: Request): Promise<Response> {
  const usuario = await usuarioApi(req);
  const parsed = parseDeleteAccountInput(await req.json().catch(() => null));
  if (!parsed.ok) throw new ErrorApi(400, parsed.error);

  const result = await deleteClientAccount({
    user: { id: usuario.id, email: usuario.email },
    password: parsed.value.password,
    ip: clientIpFromHeaders(req.headers),
    headers: req.headers,
    rateLimiter: cloudflareAuthRateLimiter,
    gateway: betterAuthAccountDeletionGateway,
  });

  if (!result.ok) {
    return jsonWithCookies({ error: result.error }, result.status);
  }
  return jsonWithCookies({ ok: true }, 200, result.cookieSource);
}
