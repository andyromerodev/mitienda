import "server-only";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import type {
  IStoreApprovalRepository,
  IStoreStatusRepository,
  PendingStoreSnapshot,
} from "../application/ports";
import type { StoreStatus } from "../domain/store-approval";

export class DrizzleStoreApprovalRepositoryImpl implements IStoreApprovalRepository {
  async approvePendingStore(storeId: string, planVenceEn: Date): Promise<PendingStoreSnapshot | null> {
    return db().transaction(async (tx) => {
      const [updated] = await tx
        .update(schema.tiendas)
        .set({
          estado: "prueba",
          planVenceEn,
        })
        .where(and(eq(schema.tiendas.id, storeId), eq(schema.tiendas.estado, "pendiente")))
        .returning({
          id: schema.tiendas.id,
          nombre: schema.tiendas.nombre,
          slug: schema.tiendas.slug,
          estado: schema.tiendas.estado,
        });
      if (!updated) return null;

      const [owner] = await tx
        .select({ email: schema.user.email, name: schema.user.name })
        .from(schema.miembros)
        .innerJoin(schema.user, eq(schema.user.id, schema.miembros.usuarioId))
        .where(and(eq(schema.miembros.tiendaId, storeId), eq(schema.miembros.rol, "dueno")))
        .limit(1);

      return {
        ...updated,
        ownerEmail: owner?.email ?? null,
        ownerName: owner?.name ?? null,
      };
    });
  }

  async rejectPendingStore(storeId: string): Promise<PendingStoreSnapshot | null> {
    return db().transaction(async (tx) => {
      const [existing] = await tx
        .select({
          id: schema.tiendas.id,
          nombre: schema.tiendas.nombre,
          slug: schema.tiendas.slug,
          estado: schema.tiendas.estado,
        })
        .from(schema.tiendas)
        .where(and(eq(schema.tiendas.id, storeId), eq(schema.tiendas.estado, "pendiente")))
        .for("update");
      if (!existing) return null;

      const [owner] = await tx
        .select({ email: schema.user.email, name: schema.user.name })
        .from(schema.miembros)
        .innerJoin(schema.user, eq(schema.user.id, schema.miembros.usuarioId))
        .where(and(eq(schema.miembros.tiendaId, storeId), eq(schema.miembros.rol, "dueno")))
        .limit(1);

      const deleted = await tx
        .delete(schema.tiendas)
        .where(and(eq(schema.tiendas.id, storeId), eq(schema.tiendas.estado, "pendiente")))
        .returning({ id: schema.tiendas.id });
      if (deleted.length === 0) return null;

      return {
        ...existing,
        ownerEmail: owner?.email ?? null,
        ownerName: owner?.name ?? null,
      };
    });
  }
}

export class DrizzleStoreStatusRepositoryImpl implements IStoreStatusRepository {
  async getStoreStatus(storeId: string): Promise<StoreStatus | null> {
    const [row] = await db()
      .select({ estado: schema.tiendas.estado })
      .from(schema.tiendas)
      .where(eq(schema.tiendas.id, storeId))
      .limit(1);
    return row?.estado ?? null;
  }

  async updateStoreStatus(storeId: string, estado: "activa" | "suspendida"): Promise<void> {
    await db().update(schema.tiendas).set({ estado }).where(eq(schema.tiendas.id, storeId));
  }
}
