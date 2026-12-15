import "server-only";
import { and, desc, eq, inArray, notInArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { ErrorApi } from "@/lib/api-app";
import { mergeCartLines, nextQuantity, type CartSyncLine } from "@/features/cart/domain/client-cart";
import { addFavorite, MAX_FAVORITES, mergeFavorites } from "@/features/favorites/domain/favorites";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type EntradaLineaCarrito = {
  productoId: string;
  cantidad: number;
  updatedAt?: string | number | null;
};

export type LineaCarritoApi = {
  productoId: string;
  cantidad: number;
  updatedAt: string;
};

export function productoIdDe(valor: unknown): string {
  if (typeof valor !== "string" || !UUID.test(valor)) throw new ErrorApi(400, "Producto inválido.");
  return valor;
}

function parseUpdatedAt(raw: string | number | null | undefined): number {
  if (typeof raw === "number" && Number.isFinite(raw) && raw > 0) return Math.trunc(raw);
  if (typeof raw === "string" && raw.trim()) {
    const ms = Date.parse(raw);
    if (Number.isFinite(ms) && ms > 0) return Math.trunc(ms);
  }
  return Date.now();
}

async function productoPublico(productoId: string) {
  const [fila] = await db()
    .select({ id: schema.productos.id })
    .from(schema.productos)
    .where(
      and(
        eq(schema.productos.id, productoId),
        eq(schema.productos.publicado, true),
        eq(schema.productos.visibleEnBuscador, true),
      ),
    )
    .limit(1);
  if (!fila) throw new ErrorApi(404, "Producto no encontrado.");
}

async function productosPublicosExistentes(ids: string[]): Promise<Set<string>> {
  const validos = [...new Set(ids.filter((id) => UUID.test(id)))];
  if (validos.length === 0) return new Set();
  const filas = await db()
    .select({ id: schema.productos.id })
    .from(schema.productos)
    .where(
      and(
        inArray(schema.productos.id, validos),
        eq(schema.productos.publicado, true),
        eq(schema.productos.visibleEnBuscador, true),
      ),
    );
  return new Set(filas.map((f) => f.id));
}

export async function idsFavoritos(usuarioId: string) {
  const filas = await db()
    .select({ productoId: schema.favoritos.productoId })
    .from(schema.favoritos)
    .where(eq(schema.favoritos.usuarioId, usuarioId))
    .orderBy(desc(schema.favoritos.createdAt));
  return filas.map((fila) => fila.productoId);
}

export async function agregarFavorito(usuarioId: string, productoId: string) {
  await productoPublico(productoId);
  const actuales = await idsFavoritos(usuarioId);
  const siguiente = addFavorite(actuales, productoId);
  if (!siguiente.added && !actuales.includes(productoId)) {
    throw new ErrorApi(409, `Puedes guardar hasta ${MAX_FAVORITES} favoritos.`);
  }
  if (siguiente.added) {
    await db().insert(schema.favoritos).values({ usuarioId, productoId }).onConflictDoNothing();
  }
  return { ids: siguiente.added ? [productoId, ...actuales] : actuales, added: siguiente.added };
}

export async function quitarFavorito(usuarioId: string, productoId: string) {
  await db()
    .delete(schema.favoritos)
    .where(and(eq(schema.favoritos.usuarioId, usuarioId), eq(schema.favoritos.productoId, productoId)));
}

export async function lineasCarrito(usuarioId: string): Promise<LineaCarritoApi[]> {
  const filas = await db()
    .select({
      productoId: schema.carritoLineas.productoId,
      cantidad: schema.carritoLineas.cantidad,
      updatedAt: schema.carritoLineas.updatedAt,
    })
    .from(schema.carritoLineas)
    .where(eq(schema.carritoLineas.usuarioId, usuarioId))
    .orderBy(desc(schema.carritoLineas.updatedAt));
  return filas.map((f) => ({
    productoId: f.productoId,
    cantidad: f.cantidad,
    updatedAt: f.updatedAt.toISOString(),
  }));
}

export async function sumarAlCarrito(usuarioId: string, productoId: string, delta = 1) {
  await productoPublico(productoId);
  const [actual] = await db()
    .select({ cantidad: schema.carritoLineas.cantidad })
    .from(schema.carritoLineas)
    .where(and(eq(schema.carritoLineas.usuarioId, usuarioId), eq(schema.carritoLineas.productoId, productoId)))
    .limit(1);
  const cantidad = nextQuantity(actual?.cantidad ?? 0, delta);
  await db()
    .insert(schema.carritoLineas)
    .values({ usuarioId, productoId, cantidad, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: [schema.carritoLineas.usuarioId, schema.carritoLineas.productoId],
      set: { cantidad, updatedAt: new Date() },
    });
  return cantidad;
}

export async function fijarCantidad(usuarioId: string, productoId: string, cantidad: number) {
  if (!Number.isInteger(cantidad) || cantidad < 1) throw new ErrorApi(400, "Cantidad inválida.");
  await productoPublico(productoId);
  const guardada = nextQuantity(0, cantidad);
  await db()
    .insert(schema.carritoLineas)
    .values({ usuarioId, productoId, cantidad: guardada, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: [schema.carritoLineas.usuarioId, schema.carritoLineas.productoId],
      set: { cantidad: guardada, updatedAt: new Date() },
    });
  return guardada;
}

export async function quitarDelCarrito(usuarioId: string, productoId: string) {
  await db()
    .delete(schema.carritoLineas)
    .where(and(eq(schema.carritoLineas.usuarioId, usuarioId), eq(schema.carritoLineas.productoId, productoId)));
}

export async function sincronizarFavoritos(usuarioId: string, locales: string[], publicos?: Set<string>) {
  const existentes = publicos ?? (await productosPublicosExistentes(locales));
  const localesValidos = locales.filter((id) => existentes.has(id));
  const servidor = await idsFavoritos(usuarioId);
  const unidos = mergeFavorites(localesValidos, servidor);

  if (unidos.length === 0) return unidos;

  const nuevos = unidos.filter((id) => !servidor.includes(id));
  const ahora = Date.now();
  if (nuevos.length > 0) {
    await db()
      .insert(schema.favoritos)
      .values(
        nuevos.map((productoId, index) => ({
          usuarioId,
          productoId,
          createdAt: new Date(ahora - index),
        })),
      )
      .onConflictDoNothing();
  }
  if (servidor.length + nuevos.length > MAX_FAVORITES) {
    await db()
      .delete(schema.favoritos)
      .where(and(eq(schema.favoritos.usuarioId, usuarioId), notInArray(schema.favoritos.productoId, unidos)));
  }
  return unidos;
}

export async function sincronizarCarrito(
  usuarioId: string,
  locales: EntradaLineaCarrito[],
  publicos?: Set<string>,
): Promise<LineaCarritoApi[]> {
  const existentes = publicos ?? (await productosPublicosExistentes(locales.map((l) => l.productoId)));
  const localesValidos: CartSyncLine[] = locales
    .filter((l) => existentes.has(l.productoId) && Number.isFinite(l.cantidad) && l.cantidad >= 1)
    .map((l) => ({
      productId: l.productoId,
      quantity: Math.trunc(l.cantidad),
      updatedAt: parseUpdatedAt(l.updatedAt),
    }));

  const servidorRaw = await lineasCarrito(usuarioId);
  const servidor: CartSyncLine[] = servidorRaw.map((l) => ({
    productId: l.productoId,
    quantity: l.cantidad,
    updatedAt: Date.parse(l.updatedAt) || 0,
  }));

  const servidorPorId = new Map(servidor.map((l) => [l.productId, l]));
  const unidos = mergeCartLines(localesValidos, servidor);

  for (const linea of unidos) {
    const prev = servidorPorId.get(linea.productId);
    if (prev && prev.quantity === linea.quantity && prev.updatedAt === linea.updatedAt) continue;
    const fecha = new Date(linea.updatedAt || Date.now());
    await db()
      .insert(schema.carritoLineas)
      .values({
        usuarioId,
        productoId: linea.productId,
        cantidad: linea.quantity,
        updatedAt: fecha,
      })
      .onConflictDoUpdate({
        target: [schema.carritoLineas.usuarioId, schema.carritoLineas.productoId],
        set: { cantidad: linea.quantity, updatedAt: fecha },
      });
  }

  return unidos.map((l) => ({
    productoId: l.productId,
    cantidad: l.quantity,
    updatedAt: new Date(l.updatedAt || Date.now()).toISOString(),
  }));
}

export async function sincronizarListas(
  usuarioId: string,
  entrada: { favoritos: string[]; carrito: EntradaLineaCarrito[] },
): Promise<{ favoritos: string[]; carrito: LineaCarritoApi[] }> {
  const todosIds = [...entrada.favoritos, ...entrada.carrito.map((l) => l.productoId)];
  const publicos = await productosPublicosExistentes(todosIds);
  const [favoritos, carrito] = await Promise.all([
    sincronizarFavoritos(usuarioId, entrada.favoritos, publicos),
    sincronizarCarrito(usuarioId, entrada.carrito, publicos),
  ]);
  return { favoritos, carrito };
}
