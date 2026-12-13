import "server-only";
import { asc, eq } from "drizzle-orm";
import { schema, type Tx } from "@/db";
import type { CategoryRepository } from "../application/manage-categories";

/** Runs inside `conTienda`, so row level security limits every query to one shop. */
export function categoryRepository(tx: Tx, shopId: string): CategoryRepository {
  const c = schema.categorias;
  return {
    list: () =>
      tx.select({ id: c.id, name: c.nombre, slug: c.slug, position: c.orden }).from(c).orderBy(asc(c.orden), asc(c.nombre)),
    insert: async ({ name, slug, position }) => {
      await tx.insert(c).values({ tiendaId: shopId, nombre: name, slug, orden: position });
    },
    update: async (id, { name, slug, position }) => {
      await tx.update(c).set({ nombre: name, slug, orden: position }).where(eq(c.id, id));
    },
    // Products keep existing: the foreign key sets their category to null.
    delete: async (id) => {
      await tx.delete(c).where(eq(c.id, id));
    },
  };
}
