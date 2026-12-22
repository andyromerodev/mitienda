import "server-only";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { schema, type Tx } from "@/db";
import { DomainError } from "@/lib/errores";
import { resolveEffectivePrice, type PriceListRule, type VariantPriceOverride } from "@/features/pricing/domain/price-list";

/*
 * Lógica de ventas compartida por la caja (mostrador) y los pedidos por WhatsApp.
 * Todas las funciones reciben el `tx` de `conTienda`, así que RLS aísla la tienda.
 *
 * Reglas:
 * - El precio lo pone el servidor (nunca el cliente): precio de la variante.
 * - Una venta 'pagada' descuenta stock con movimientos tipo 'venta' (cantidad negativa).
 * - Una venta 'pendiente' (pedido) no toca el stock hasta confirmarVenta().
 * - Anular una venta pagada devuelve el stock con movimientos tipo 'devolucion'.
 * - ventas.total = suma de cantidad * precio_unitario de sus items.
 */

const { ventas, ventaItems, variantes, productos, movimientosInventario, listasPrecios, preciosVariante } = schema;

/**
 * Precio que se cobra: el de oferta si está vigente (misma regla que la vitrina:
 * precio_oferta < precio y oferta_hasta nula o futura), si no el precio normal.
 * Requiere un join con productos.
 */
export const PRECIO_VIGENTE = sql<string>`(case when ${variantes.precioOferta} > 0 and ${variantes.precioOferta} < ${variantes.precio}
  and (${productos.ofertaHasta} is null or ${productos.ofertaHasta} > now()) then ${variantes.precioOferta} else ${variantes.precio} end)`;

export type ItemSolicitado = { varianteId: string; cantidad: number };

export const MAX_ITEMS_VENTA = 100;
export const MAX_CANTIDAD_ITEM = 9999;

/** Lock de transacción por tienda (reentrante dentro de la misma transacción). */
async function bloquearNumeracion(tx: Tx, tiendaId: string) {
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${"ventas:" + tiendaId}))`);
}

/** Número correlativo por tienda. El advisory lock serializa ventas simultáneas de la misma tienda. */
export async function siguienteNumeroVenta(tx: Tx, tiendaId: string): Promise<number> {
  await bloquearNumeracion(tx, tiendaId);
  const [{ n }] = await tx
    .select({ n: sql<number>`coalesce(max(${ventas.numero}), 0)::int + 1` })
    .from(ventas)
    .where(eq(ventas.tiendaId, tiendaId));
  return n;
}

/** Suma cantidades repetidas de la misma variante y valida límites. */
function consolidar(items: ItemSolicitado[]): ItemSolicitado[] {
  const mapa = new Map<string, number>();
  for (const { varianteId, cantidad } of items) {
    if (!Number.isInteger(cantidad) || cantidad < 1) throw new DomainError("Las cantidades deben ser números enteros mayores a 0.");
    mapa.set(varianteId, (mapa.get(varianteId) ?? 0) + cantidad);
  }
  const lista = [...mapa].map(([varianteId, cantidad]) => ({ varianteId, cantidad }));
  if (lista.length === 0) throw new DomainError("Agrega al menos un producto.");
  if (lista.length > MAX_ITEMS_VENTA) throw new DomainError(`Máximo ${MAX_ITEMS_VENTA} productos distintos por venta.`);
  if (lista.some((i) => i.cantidad > MAX_CANTIDAD_ITEM)) throw new DomainError(`Máximo ${MAX_CANTIDAD_ITEM} unidades por producto.`);
  return lista;
}

type VarianteBloqueada = {
  id: string;
  nombre: string;
  producto: string;
  precio: string;
  precioVenta: string;
  costo: string | null;
  activa: boolean;
};

/**
 * Bloquea las variantes (en orden de id para evitar interbloqueos) y devuelve
 * sus datos. Así dos ventas simultáneas no venden el mismo último stock.
 */
async function bloquearVariantes(tx: Tx, ids: string[]): Promise<Map<string, VarianteBloqueada>> {
  const ordenados = [...ids].sort();
  await tx.select({ id: variantes.id }).from(variantes).where(inArray(variantes.id, ordenados)).orderBy(asc(variantes.id)).for("update");
  const filas = await tx
    .select({
      id: variantes.id,
      nombre: variantes.nombre,
      producto: productos.nombre,
      precio: variantes.precio,
      precioVenta: PRECIO_VIGENTE,
      costo: variantes.costo,
      activa: variantes.activa,
    })
    .from(variantes)
    .innerJoin(productos, eq(productos.id, variantes.productoId))
    .where(inArray(variantes.id, ordenados));
  const mapa = new Map(filas.map((f) => [f.id, f]));
  for (const id of ids) if (!mapa.has(id)) throw new DomainError("Uno de los productos ya no existe. Actualiza la página.");
  return mapa;
}

async function stockDe(tx: Tx, ids: string[]): Promise<Map<string, number>> {
  const filas = await tx
    .select({
      varianteId: movimientosInventario.varianteId,
      stock: sql<number>`coalesce(sum(${movimientosInventario.cantidad}), 0)::int`,
    })
    .from(movimientosInventario)
    .where(inArray(movimientosInventario.varianteId, ids))
    .groupBy(movimientosInventario.varianteId);
  return new Map(filas.map((f) => [f.varianteId, f.stock]));
}

export function descripcionVariante(v: { producto: string; nombre: string }): string {
  return v.nombre && v.nombre !== "Única" ? `${v.producto} (${v.nombre})` : v.producto;
}

function precioDeVenta(v: VarianteBloqueada): string {
  return v.precioVenta;
}

/** Verifica que haya stock para todos los items; lanza un error claro si no. */
async function validarStock(tx: Tx, items: ItemSolicitado[], datos: Map<string, VarianteBloqueada>) {
  const stock = await stockDe(
    tx,
    items.map((i) => i.varianteId),
  );
  const faltan = items.filter((i) => (stock.get(i.varianteId) ?? 0) < i.cantidad);
  if (faltan.length) {
    const detalle = faltan.map((i) => `${descripcionVariante(datos.get(i.varianteId)!)}: hay ${stock.get(i.varianteId) ?? 0}`).join("; ");
    throw new DomainError(`No hay suficiente stock. ${detalle}.`);
  }
}

async function descontarStock(
  tx: Tx,
  args: { tiendaId: string; ventaId: string; numero: number; usuarioId: string | null; items: { varianteId: string; cantidad: number; costo: string | null }[] },
) {
  await tx.insert(movimientosInventario).values(
    args.items.map((i) => ({
      tiendaId: args.tiendaId,
      varianteId: i.varianteId,
      tipo: "venta" as const,
      cantidad: -i.cantidad,
      costoUnitario: i.costo,
      nota: `Venta #${args.numero}`,
      ventaId: args.ventaId,
      usuarioId: args.usuarioId,
    })),
  );
}

export type DatosVenta = {
  /** Id opcional generado por el cliente: si ya existe una venta con ese id, se devuelve esa (evita duplicados por doble envío). */
  id?: string;
  tiendaId: string;
  usuarioId: string | null;
  items: ItemSolicitado[];
  canal?: "mostrador" | "web" | "whatsapp";
  estado?: "pagada" | "pendiente";
  metodoPago?: string | null;
  clienteNombre?: string | null;
  clienteTelefono?: string | null;
  entrega?: string | null;
  direccion?: string | null;
  nota?: string | null;
  listaPrecioId?: string | null;
  /** Allows offline sync to record already-completed physical sales even if concurrent stock went negative. */
  allowNegativeStock?: boolean;
};

/**
 * Crea una venta con sus items. Si `estado` es 'pagada' (por defecto) valida
 * y descuenta el stock en la misma transacción.
 */
export async function crearVenta(tx: Tx, d: DatosVenta): Promise<{ id: string; numero: number; total: string; repetida?: boolean }> {
  const estado = d.estado ?? "pagada";
  if (d.id) {
    await bloquearNumeracion(tx, d.tiendaId);
    const [ya] = await tx.select({ id: ventas.id, numero: ventas.numero, total: ventas.total }).from(ventas).where(eq(ventas.id, d.id));
    if (ya) return { ...ya, repetida: true };
  }
  const items = consolidar(d.items);
  const datos = await bloquearVariantes(
    tx,
    items.map((i) => i.varianteId),
  );
  const inactiva = items.find((i) => !datos.get(i.varianteId)!.activa);
  if (inactiva) throw new DomainError(`${descripcionVariante(datos.get(inactiva.varianteId)!)} no está disponible.`);
  if (estado === "pagada" && !d.allowNegativeStock) await validarStock(tx, items, datos);

  let listaActiva: PriceListRule | null = null;
  let overrides = new Map<string, VariantPriceOverride>();
  if (d.listaPrecioId) {
    const [lp] = await tx
      .select()
      .from(listasPrecios)
      .where(and(eq(listasPrecios.id, d.listaPrecioId), eq(listasPrecios.activa, true)));
    if (lp) {
      listaActiva = {
        id: lp.id,
        nombre: lp.nombre,
        tipo: lp.tipo,
        descuentoPorcentaje: lp.descuentoPorcentaje != null ? Number(lp.descuentoPorcentaje) : null,
        cantidadMinima: lp.cantidadMinima,
        activa: lp.activa,
      };
      const rows = await tx
        .select()
        .from(preciosVariante)
        .where(and(eq(preciosVariante.listaPrecioId, lp.id), inArray(preciosVariante.varianteId, items.map((i) => i.varianteId))));
      overrides = new Map(
        rows.map((r) => [
          r.varianteId,
          { listaPrecioId: r.listaPrecioId, varianteId: r.varianteId, precio: Number(r.precio), cantidadMinima: r.cantidadMinima },
        ]),
      );
    }
  }

  const lineas = items.map((i) => {
    const v = datos.get(i.varianteId)!;
    const resolved = resolveEffectivePrice({
      basePrice: Number(v.precio),
      salePrice: Number(precioDeVenta(v)),
      quantity: i.cantidad,
      priceList: listaActiva,
      override: overrides.get(i.varianteId),
    });
    return { ...i, descripcion: descripcionVariante(v), precio: resolved.unitPrice.toFixed(2), costo: v.costo };
  });
  // Suma en céntimos para no arrastrar errores de punto flotante.
  const centimos = lineas.reduce((s, l) => s + Math.round(Number(l.precio) * 100) * l.cantidad, 0);
  const total = (centimos / 100).toFixed(2);

  const numero = await siguienteNumeroVenta(tx, d.tiendaId);
  const [venta] = await tx
    .insert(ventas)
    .values({
      ...(d.id ? { id: d.id } : {}),
      tiendaId: d.tiendaId,
      numero,
      canal: d.canal ?? "mostrador",
      estado,
      metodoPago: d.metodoPago ?? null,
      clienteNombre: d.clienteNombre ?? null,
      clienteTelefono: d.clienteTelefono ?? null,
      entrega: d.entrega ?? null,
      direccion: d.direccion ?? null,
      nota: d.nota ?? null,
      listaPrecioId: listaActiva?.id ?? null,
      listaPrecioNombre: listaActiva?.nombre ?? null,
      total,
      usuarioId: d.usuarioId,
    })
    .returning({ id: ventas.id });

  await tx.insert(ventaItems).values(
    lineas.map((l) => ({
      tiendaId: d.tiendaId,
      ventaId: venta.id,
      varianteId: l.varianteId,
      descripcion: l.descripcion,
      cantidad: l.cantidad,
      precioUnitario: l.precio,
      costoUnitario: l.costo,
    })),
  );

  if (estado === "pagada") {
    await descontarStock(tx, { tiendaId: d.tiendaId, ventaId: venta.id, numero, usuarioId: d.usuarioId, items: lineas });
  }
  return { id: venta.id, numero, total };
}

async function bloquearVenta(tx: Tx, ventaId: string) {
  const [venta] = await tx.select().from(ventas).where(eq(ventas.id, ventaId)).for("update");
  if (!venta) throw new DomainError("Venta no encontrada.");
  return venta;
}

/** Pasa un pedido 'pendiente' a 'pagada' y descuenta el stock. */
export async function confirmarVenta(
  tx: Tx,
  d: { tiendaId: string; ventaId: string; usuarioId: string | null; metodoPago?: string | null },
): Promise<{ numero: number }> {
  const venta = await bloquearVenta(tx, d.ventaId);
  if (venta.estado !== "pendiente") throw new DomainError(venta.estado === "pagada" ? "Ese pedido ya fue confirmado." : "Ese pedido está anulado.");
  const filas = await tx
    .select({ varianteId: ventaItems.varianteId, cantidad: ventaItems.cantidad, costo: ventaItems.costoUnitario })
    .from(ventaItems)
    .where(eq(ventaItems.ventaId, venta.id));
  const items = consolidar(filas);
  const datos = await bloquearVariantes(
    tx,
    items.map((i) => i.varianteId),
  );
  await validarStock(tx, items, datos);
  await descontarStock(tx, {
    tiendaId: d.tiendaId,
    ventaId: venta.id,
    numero: venta.numero,
    usuarioId: d.usuarioId,
    items: items.map((i) => ({ ...i, costo: filas.find((f) => f.varianteId === i.varianteId)?.costo ?? datos.get(i.varianteId)!.costo })),
  });
  await tx
    .update(ventas)
    .set({ estado: "pagada", metodoPago: d.metodoPago ?? venta.metodoPago })
    .where(eq(ventas.id, venta.id));
  return { numero: venta.numero };
}

/** Anula una venta o pedido. Si estaba pagada, devuelve el stock. */
export async function anularVenta(tx: Tx, d: { tiendaId: string; ventaId: string; usuarioId: string | null }): Promise<{ numero: number }> {
  const venta = await bloquearVenta(tx, d.ventaId);
  if (venta.estado === "anulada") throw new DomainError("Esa venta ya estaba anulada.");
  if (venta.estado === "pagada") {
    // Devuelve exactamente lo que salió por esta venta.
    const salidas = await tx
      .select({ varianteId: movimientosInventario.varianteId, cantidad: sql<number>`sum(${movimientosInventario.cantidad})::int` })
      .from(movimientosInventario)
      .where(and(eq(movimientosInventario.ventaId, venta.id), eq(movimientosInventario.tipo, "venta")))
      .groupBy(movimientosInventario.varianteId);
    const aDevolver = salidas.filter((s) => s.cantidad < 0);
    if (aDevolver.length) {
      await tx.insert(movimientosInventario).values(
        aDevolver.map((s) => ({
          tiendaId: d.tiendaId,
          varianteId: s.varianteId,
          tipo: "devolucion" as const,
          cantidad: -s.cantidad,
          nota: `Anulación de venta #${venta.numero}`,
          ventaId: venta.id,
          usuarioId: d.usuarioId,
        })),
      );
    }
  }
  await tx
    .update(ventas)
    .set({ estado: "anulada", anuladaAt: new Date(), anuladaPor: d.usuarioId })
    .where(eq(ventas.id, venta.id));
  return { numero: venta.numero };
}
