import { and, eq } from "drizzle-orm";
import { conTienda, schema } from "@/db";
import { suscripcionVigente } from "@/lib/acceso";
import { ErrorApi, json, miembroApi, ruta } from "@/lib/api-app";
import { parseSyncPayload } from "@/lib/offline-sync";
import { canAccessInventory, canAccessPOS } from "@/lib/rbac";
import { crearVenta } from "@/lib/ventas";

type Ctx = { params: Promise<{ slug: string }> };

/**
 * POST /api/app/tiendas/[slug]/sync
 * Idempotently applies offline POS sales (keyed by `clientId`) and inventory movements (`clientMutationId`).
 */
export const POST = ruta(async (req, { params }: Ctx) => {
  const { slug } = await params;
  const { tienda, usuario, rol } = await miembroApi(req, slug);

  if (!suscripcionVigente(tienda)) {
    throw new ErrorApi(403, "Tu plan venció. Renuévalo para sincronizar operaciones.");
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw new ErrorApi(400, "JSON inválido.");
  }

  const parsed = parseSyncPayload(body);
  if (!parsed.success) {
    throw new ErrorApi(400, parsed.error.issues[0]?.message ?? "Lote de sincronización inválido.");
  }

  const { ventas, movimientos } = parsed.data;
  if (ventas.length > 0 && !canAccessPOS(rol)) {
    throw new ErrorApi(403, "Tu rol no tiene permiso para sincronizar ventas.");
  }
  if (movimientos.length > 0 && !canAccessInventory(rol)) {
    throw new ErrorApi(403, "Tu rol no tiene permiso para sincronizar movimientos de inventario.");
  }

  const ventasResultados: Array<
    { clientId: string; ok: true; id: string; numero: number; total: string; repetida?: boolean } | { clientId: string; ok: false; error: string }
  > = [];

  for (const v of ventas) {
    try {
      const res = await conTienda(tienda.id, (tx) =>
        crearVenta(tx, {
          id: v.clientId,
          tiendaId: tienda.id,
          usuarioId: usuario.id,
          canal: "mostrador",
          estado: "pagada",
          metodoPago: v.metodoPago,
          clienteNombre: v.clienteNombre || null,
          listaPrecioId: v.listaPrecioId ?? null,
          items: v.items,
          allowNegativeStock: true,
        }),
      );
      ventasResultados.push({ clientId: v.clientId, ok: true, ...res });
    } catch (e) {
      ventasResultados.push({
        clientId: v.clientId,
        ok: false,
        error: e instanceof Error ? e.message : "No se pudo sincronizar la venta.",
      });
    }
  }

  const movimientosResultados: Array<
    { clientMutationId: string; ok: true; repetida: boolean } | { clientMutationId: string; ok: false; error: string }
  > = [];

  for (const m of movimientos) {
    try {
      const delta = m.tipo === "salida" ? -Math.abs(m.cantidad) : m.tipo === "entrada" ? Math.abs(m.cantidad) : m.cantidad;
      const inserted = await conTienda(tienda.id, async (tx) => {
        const [variant] = await tx
          .select({ id: schema.variantes.id })
          .from(schema.variantes)
          .where(and(eq(schema.variantes.id, m.varianteId), eq(schema.variantes.tiendaId, tienda.id)))
          .limit(1);
        if (!variant) throw new Error("Variante no encontrada.");

        return tx
          .insert(schema.movimientosInventario)
          .values({
            tiendaId: tienda.id,
            varianteId: m.varianteId,
            tipo: m.tipo,
            cantidad: delta,
            nota: m.nota || null,
            clientMutationId: m.clientMutationId,
            usuarioId: usuario.id,
          })
          .onConflictDoNothing()
          .returning({ id: schema.movimientosInventario.id });
      });
      movimientosResultados.push({ clientMutationId: m.clientMutationId, ok: true, repetida: inserted.length === 0 });
    } catch (e) {
      movimientosResultados.push({
        clientMutationId: m.clientMutationId,
        ok: false,
        error: e instanceof Error ? e.message : "No se pudo sincronizar el movimiento.",
      });
    }
  }

  return json({
    serverTime: new Date().toISOString(),
    ventas: ventasResultados,
    movimientos: movimientosResultados,
  });
});
