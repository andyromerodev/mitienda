import { z } from "zod";
import { VALORES_METODO_PAGO } from "./metodos-pago";

export const MAX_SYNC_BATCH = 100;

export const syncSaleSchema = z.object({
  clientId: z.uuid(),
  metodoPago: z.enum(VALORES_METODO_PAGO),
  clienteNombre: z.string().trim().max(80).optional(),
  listaPrecioId: z.uuid().nullable().optional(),
  items: z
    .array(
      z.object({
        varianteId: z.uuid(),
        cantidad: z.number().int().min(1).max(9999),
      }),
    )
    .min(1)
    .max(100),
});

export const syncMovementSchema = z.object({
  clientMutationId: z.uuid(),
  varianteId: z.uuid(),
  tipo: z.enum(["entrada", "salida", "ajuste"]),
  cantidad: z.number().int().refine((n) => n !== 0, "La cantidad no puede ser 0."),
  nota: z.string().trim().max(200).optional(),
});

export const syncPayloadSchema = z
  .object({
    ventas: z.array(syncSaleSchema).max(MAX_SYNC_BATCH).default([]),
    movimientos: z.array(syncMovementSchema).max(MAX_SYNC_BATCH).default([]),
  })
  .refine((d) => d.ventas.length + d.movimientos.length <= MAX_SYNC_BATCH, {
    message: `Máximo ${MAX_SYNC_BATCH} operaciones por lote.`,
  });

export type SyncPayload = z.infer<typeof syncPayloadSchema>;

export function parseSyncPayload(input: unknown) {
  return syncPayloadSchema.safeParse(input);
}
