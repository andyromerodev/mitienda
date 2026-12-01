import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getAuth } from "@/lib/auth";
import type { Rol, Tienda } from "@/db/schema";

/** Sesión actual (o null). Cacheada por request. */
export const getSesion = cache(async () => {
  const h = await headers(); // primero: marca la ruta como dinámica
  return getAuth().api.getSession({ headers: h });
});

export async function requireUsuario() {
  const sesion = await getSesion();
  if (!sesion) redirect("/ingresar");
  return sesion.user;
}

export async function requireAdmin() {
  const usuario = await requireUsuario();
  // Leemos de la base y no de la cookie, por si se le quitó el permiso hace poco.
  const [fila] = await db().select({ esAdmin: schema.user.esAdmin }).from(schema.user).where(eq(schema.user.id, usuario.id));
  if (!fila?.esAdmin) notFound();
  return usuario;
}

export const getTiendaPorSlug = cache(async (slug: string): Promise<Tienda | null> => {
  const [tienda] = await db().select().from(schema.tiendas).where(eq(schema.tiendas.slug, slug)).limit(1);
  return tienda ?? null;
});

/** Tiendas a las que pertenece el usuario, con su rol. */
export async function misTiendas(usuarioId: string) {
  return db()
    .select({ tienda: schema.tiendas, rol: schema.miembros.rol })
    .from(schema.miembros)
    .innerJoin(schema.tiendas, eq(schema.tiendas.id, schema.miembros.tiendaId))
    .where(eq(schema.miembros.usuarioId, usuarioId))
    .orderBy(schema.tiendas.nombre);
}

export type ContextoTienda = {
  usuario: Awaited<ReturnType<typeof requireUsuario>>;
  tienda: Tienda;
  rol: Rol;
};

/**
 * Verifica que el usuario sea miembro de la tienda `slug` y, si se indica,
 * que tenga uno de los roles permitidos. Úsalo al inicio de cada página
 * del panel y de cada Server Action.
 */
export const requireMiembro = cache(async (slug: string, roles?: Rol[]): Promise<ContextoTienda> => {
  const usuario = await requireUsuario();
  const [fila] = await db()
    .select({ tienda: schema.tiendas, rol: schema.miembros.rol })
    .from(schema.miembros)
    .innerJoin(schema.tiendas, eq(schema.tiendas.id, schema.miembros.tiendaId))
    .where(and(eq(schema.tiendas.slug, slug), eq(schema.miembros.usuarioId, usuario.id)))
    .limit(1);
  if (!fila) notFound();
  if (roles && !roles.includes(fila.rol)) {
    throw new Error("No tienes permiso para esta acción.");
  }
  return { usuario, tienda: fila.tienda, rol: fila.rol };
});

export const esDueno = (ctx: { rol: Rol }) => ctx.rol === "dueno";

/** ¿La suscripción de la tienda está vigente? */
export function suscripcionVigente(tienda: Tienda): boolean {
  if (tienda.estado === "suspendida") return false;
  if (!tienda.planVenceEn) return false;
  return tienda.planVenceEn.getTime() > Date.now();
}

/** Días que faltan para que venza el plan (negativo si ya venció). */
export function diasParaVencer(tienda: Tienda): number {
  if (!tienda.planVenceEn) return 0;
  return Math.ceil((tienda.planVenceEn.getTime() - Date.now()) / (24 * 60 * 60 * 1000));
}
