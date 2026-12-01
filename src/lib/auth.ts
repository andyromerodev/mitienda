import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db, schema } from "@/db";

function crearAuth() {
  return betterAuth({
    secret: process.env.BETTER_AUTH_SECRET,
    baseURL: process.env.BETTER_AUTH_URL,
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
    plugins: [nextCookies()],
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
