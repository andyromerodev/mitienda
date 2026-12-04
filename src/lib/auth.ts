import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { expo } from "@better-auth/expo";
import { captcha } from "better-auth/plugins/captcha";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { and, count, eq, gt, like } from "drizzle-orm";
import { db, schema } from "@/db";
import { secretoTurnstile } from "@/lib/turnstile";
import { correoRestablecer, enviarCorreo } from "@/lib/correo";
import { MAX_CORREOS_RESTABLECER_POR_DIA, permitirPedidoCorreo } from "@/lib/limites";

/** Envía el enlace salvo que la cuenta ya recibió demasiados hoy (sin avisar, para no revelar nada). */
async function enviarRestablecer(user: { id: string; email: string; name: string }, url: string) {
  const desde = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [{ total }] = await db()
    .select({ total: count() })
    .from(schema.verification)
    .where(
      and(
        eq(schema.verification.value, user.id),
        like(schema.verification.identifier, "reset-password:%"),
        gt(schema.verification.createdAt, desde),
      ),
    );
  if (total > MAX_CORREOS_RESTABLECER_POR_DIA) {
    console.warn(`[restablecer] tope diario alcanzado para ${user.id}`);
    return;
  }
  const { asunto, html, texto } = correoRestablecer(user.name, url);
  await enviarCorreo({ para: user.email, nombre: user.name, asunto, html, texto });
}

/** En Workers, termina el envío después de responder (así no se filtra por tiempos si el correo existe). */
function enSegundoPlano(promesa: Promise<unknown>) {
  const segura = promesa.catch((e) => console.error("[segundo plano]", e));
  try {
    getCloudflareContext().ctx.waitUntil(segura);
  } catch {
    void segura;
  }
}

function crearAuth() {
  return betterAuth({
    secret: process.env.BETTER_AUTH_SECRET,
    baseURL: process.env.BETTER_AUTH_URL,
    // App móvil (Expo): esquema propio y, en desarrollo, Expo Go y la versión web de la app.
    trustedOrigins: ["mitienda://", ...(process.env.NODE_ENV !== "production" ? ["exp://", "http://localhost:8081"] : [])],
    database: drizzleAdapter(db(), {
      provider: "pg",
      schema: {
        user: schema.user,
        session: schema.session,
        account: schema.account,
        verification: schema.verification,
      },
    }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      resetPasswordTokenExpiresIn: 60 * 60, // 1 hora
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: ({ user, url }) => enviarRestablecer(user, url),
    },
    user: {
      additionalFields: {
        // Solo se cambia desde la base de datos; el formulario no puede enviarlo.
        esAdmin: { type: "boolean", defaultValue: false, input: false },
      },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 30, // 30 días
      cookieCache: { enabled: true, maxAge: 5 * 60 },
    },
    advanced: { backgroundTasks: { handler: enSegundoPlano } },
    hooks: {
      // Freno por IP y por correo antes de generar un enlace de restablecer.
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== "/request-password-reset") return;
        const ip = ctx.headers?.get("cf-connecting-ip") ?? "sin-ip";
        const email = String((ctx.body as { email?: unknown } | undefined)?.email ?? "").trim().toLowerCase();
        if (!(await permitirPedidoCorreo([`ip:${ip}`, `correo:${email}`]))) {
          throw new APIError("TOO_MANY_REQUESTS", {
            message: "Demasiados intentos. Espera un minuto.",
            code: "TOO_MANY_REQUESTS",
          });
        }
      }),
    },
    plugins: [
      // Turnstile en el registro y en "olvidé mi contraseña": frena a los bots aunque llamen la API directo.
      captcha({
        provider: "cloudflare-turnstile",
        secretKey: secretoTurnstile() ?? "",
        endpoints: ["/sign-up/email", "/request-password-reset"],
      }),
      expo(),
      nextCookies(),
    ],
  });
}

type Auth = ReturnType<typeof crearAuth>;
let instancia: Auth | undefined;

/**
 * Better Auth se crea de forma perezosa para no abrir conexiones durante el build.
 * En Workers cada request obtiene un pool nuevo a través de `db()`.
 */
export function getAuth(): Auth {
  // En Cloudflare cada request debe tener su propia conexión, así que no
  // reutilizamos la instancia fuera de desarrollo.
  if (process.env.NODE_ENV !== "production") return (instancia ??= crearAuth());
  return crearAuth();
}

export type Sesion = Auth["$Infer"]["Session"];
