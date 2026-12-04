import "server-only";
import { cache } from "react";
import { Pool } from "@neondatabase/serverless";
import { sql } from "drizzle-orm";
import { drizzle, type NeonDatabase } from "drizzle-orm/neon-serverless";
import * as schema from "./schema";

export type DB = NeonDatabase<typeof schema>;
export type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];

function crearDb(): DB {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Falta la variable DATABASE_URL");
  // En Cloudflare Workers no se puede reutilizar un socket entre requests,
  // por eso creamos el Pool por request (ver `db()` abajo).
  const pool = new Pool({ connectionString: url });
  return drizzle({ client: pool, schema });
}

/**
 * Conexión "de plataforma": rol dueño, NO pasa por RLS.
 * Úsala solo para cosas que cruzan tiendas: auth, resolver subdominio,
 * membresías, administración de pagos. Para datos de una tienda usa `conTienda`.
 */
export const db = cache(crearDb);

/**
 * Ejecuta `fn` dentro de una transacción aislada a una tienda mediante RLS.
 * Postgres rechaza cualquier fila de otra tienda aunque la consulta se olvide
 * de filtrar por `tienda_id`.
 */
export async function conTienda<T>(tiendaId: string, fn: (tx: Tx) => Promise<T>): Promise<T> {
  return db().transaction(async (tx) => {
    await tx.execute(sql`select set_config('app.tienda_id', ${tiendaId}, true)`);
    await tx.execute(sql`set local role app_tienda`);
    return fn(tx);
  });
}

/**
 * Lecturas públicas que cruzan tiendas (Clasificados, Ofertas). Corre con el
 * rol app_publico: solo SELECT y RLS deja ver únicamente tiendas en el
 * directorio con plan vigente y productos publicados (ver 0002_directorio_ofertas.sql).
 */
export async function conPublico<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
  return db().transaction(
    async (tx) => {
      await tx.execute(sql`set local role app_publico`);
      return fn(tx);
    },
    { accessMode: "read only" },
  );
}

export { schema };
