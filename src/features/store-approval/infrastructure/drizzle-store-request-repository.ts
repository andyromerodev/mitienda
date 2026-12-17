import "server-only";
import { and, count, eq, gt, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import type { IStoreRequestRepository, NewPendingStoreInput } from "../application/ports";

export class DrizzleStoreRequestRepositoryImpl implements IStoreRequestRepository {
  async countPendingOrTrialByOwner(ownerId: string): Promise<number> {
    const [{ total }] = await db()
      .select({ total: count() })
      .from(schema.miembros)
      .innerJoin(schema.tiendas, eq(schema.tiendas.id, schema.miembros.tiendaId))
      .where(
        and(
          eq(schema.miembros.usuarioId, ownerId),
          eq(schema.miembros.rol, "dueno"),
          inArray(schema.tiendas.estado, ["pendiente", "prueba"]),
        ),
      );
    return total;
  }

  async countCreatedSince(since: Date): Promise<number> {
    const [{ total }] = await db()
      .select({ total: count() })
      .from(schema.tiendas)
      .where(gt(schema.tiendas.createdAt, since));
    return total;
  }

  async createPendingStore(input: NewPendingStoreInput): Promise<void> {
    await db().transaction(async (tx) => {
      const [tienda] = await tx
        .insert(schema.tiendas)
        .values({
          nombre: input.nombre,
          slug: input.slug,
          rubro: input.rubro,
          whatsapp: input.whatsapp,
          pais: input.pais,
          moneda: input.moneda,
          departamento: input.departamento,
          provincia: input.provincia,
          distrito: input.distrito,
          estado: input.estado,
          planId: input.planId,
          planVenceEn: input.planVenceEn,
        })
        .returning({ id: schema.tiendas.id });
      await tx.insert(schema.miembros).values({
        tiendaId: tienda.id,
        usuarioId: input.ownerId,
        rol: "dueno",
      });
    });
  }
}
