"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, count, eq, max } from "drizzle-orm";
import { z } from "zod";
import { conTienda, db, schema, type Tx } from "@/db";
import { nextPosition } from "@/features/categories/domain/category";
import { createOnce } from "@/features/products/application/create-once";
import { parseClientId } from "@/features/products/domain/product-input";
import { productDeletionError } from "@/features/products/infrastructure/product-deletion-error";
import { requireMiembro } from "@/lib/acceso";
import { getCountryConfig } from "@/lib/countries";
import { endOfDayInTimeZone } from "@/lib/fechas";
import { variantValuesForUpdate } from "@/features/store-membership/domain/cost-visibility";
import { rolesForCatalogWrites } from "@/features/store-membership/domain/write-permissions";
import { type EstadoAccion, esErrorDeNext, mensajeDeError } from "@/lib/acciones";
import { exigirPlanVigente, frenarRafagas, limitesDe } from "@/lib/limites";
import { BUCKET_PRODUCTOS, borrarObjeto, subirObjeto, validarImagen } from "@/lib/storage";
import { parseAtributos, slugify } from "@/lib/utils";

const precio = z.coerce.number().min(0, "El precio no puede ser negativo").max(9_999_999);
const precioOpcional = z.preprocess((v) => (v === "" || v == null ? undefined : v), precio.optional());
const entero = z.coerce.number().int().min(0);
const texto = (max = 200) =>
  z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), z.string().trim().max(max).optional());

const esquemaProducto = (timeZone: string) => z.object({
  nombre: z.string().trim().min(2, "El nombre es muy corto").max(150),
  descripcion: texto(5000),
  marca: texto(80),
  categoria: texto(80),
  atributos: z.string().optional().transform(parseAtributos),
  publicado: z.preprocess((v) => v === "on" || v === "true", z.boolean()),
  visibleEnBuscador: z.preprocess((v) => v === "on" || v === "true", z.boolean()),
  mostrarPrecioPublico: z.preprocess((v) => v === "on" || v === "true", z.boolean()),
  mostrarStockPublico: z.preprocess((v) => v === "on" || v === "true", z.boolean()),
  promo: texto(30),
  // "2026-12-31" -> end of that day in the store's time zone.
  ofertaHasta: z.preprocess(
    (v) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? endOfDayInTimeZone(v, timeZone) : undefined),
    z.date().optional(),
  ),
});

const esquemaVariante = z.object({
  nombreVariante: texto(80),
  sku: texto(60),
  codigoBarras: texto(60),
  precio,
  precioOferta: precioOpcional,
  costo: precioOpcional,
  stockMinimo: z.preprocess((v) => (v === "" || v == null ? 0 : v), entero),
  atributosVariante: z.string().optional().transform(parseAtributos),
}).refine((v) => v.precioOferta == null || v.precioOferta < v.precio, {
  message: "El precio de oferta debe ser menor que el precio de venta.",
});

function leer(datos: FormData) {
  return Object.fromEntries(Array.from(datos.keys()).map((k) => [k, datos.get(k)]));
}

async function categoriaId(tx: Tx, tiendaId: string, nombre?: string): Promise<string | null> {
  if (!nombre) return null;
  const slug = slugify(nombre);
  const [existente] = await tx.select({ id: schema.categorias.id }).from(schema.categorias).where(eq(schema.categorias.slug, slug));
  if (existente) return existente.id;
  const orden = nextPosition(await tx.select({ position: schema.categorias.orden }).from(schema.categorias));
  const [nueva] = await tx.insert(schema.categorias).values({ tiendaId, nombre, slug, orden }).returning({ id: schema.categorias.id });
  return nueva.id;
}

async function slugLibre(tx: Tx, base: string, excluirId?: string): Promise<string> {
  const raiz = slugify(base) || "producto";
  for (let i = 0; i < 50; i++) {
    const candidato = i === 0 ? raiz : `${raiz}-${i + 1}`;
    const [fila] = await tx.select({ id: schema.productos.id }).from(schema.productos).where(eq(schema.productos.slug, candidato));
    if (!fila || fila.id === excluirId) return candidato;
  }
  return `${raiz}-${crypto.randomUUID().slice(0, 6)}`;
}

/** Images live in another table: touching the product puts the change in the incremental catalog. */
async function marcarProductoCambiado(tx: Tx, productoId: string) {
  await tx.update(schema.productos).set({ updatedAt: new Date() }).where(eq(schema.productos.id, productoId));
}

async function guardarImagenes(tx: Tx, tiendaId: string, productoId: string, archivos: File[], maxImagenes: number) {
  const validos = archivos.filter((a) => a && a.size > 0);
  if (validos.length === 0) return;
  const [{ total }] = await tx.select({ total: count() }).from(schema.imagenesProducto).where(eq(schema.imagenesProducto.productoId, productoId));
  if (total + validos.length > maxImagenes) throw new Error(`Máximo ${maxImagenes} imágenes por producto en tu plan.`);
  const [{ ultimo }] = await tx.select({ ultimo: max(schema.imagenesProducto.orden) }).from(schema.imagenesProducto).where(eq(schema.imagenesProducto.productoId, productoId));
  const inicio = (ultimo ?? -1) + 1;
  // Valida todo primero y sube en paralelo: con varias fotos tarda lo que la más lenta, no la suma.
  const claves = validos.map((archivo) => `${tiendaId}/${productoId}/${crypto.randomUUID()}.${validarImagen(archivo)}`);
  const subidas = await Promise.all(
    validos.map((archivo, i) => subirObjeto(BUCKET_PRODUCTOS(), claves[i], archivo, "public, max-age=31536000, immutable")),
  );
  await tx
    .insert(schema.imagenesProducto)
    .values(subidas.map(({ clave, url }, i) => ({ tiendaId, productoId, clave, url, orden: inicio + i })));
  await marcarProductoCambiado(tx, productoId);
}

/* ----------------------------------------------------------------------------- */

export async function crearProducto(slug: string, _: EstadoAccion, datos: FormData): Promise<EstadoAccion> {
  let productoId: string;
  try {
    const { tienda, usuario } = await requireMiembro(slug, rolesForCatalogWrites());
    exigirPlanVigente(tienda);
    await frenarRafagas(usuario.id);
    const p = esquemaProducto(getCountryConfig(tienda.pais).timeZone).safeParse(leer(datos));
    if (!p.success) return { error: p.error.issues[0].message };
    const v = esquemaVariante.safeParse(leer(datos));
    if (!v.success) return { error: v.error.issues[0].message };
    const stockInicial = entero.catch(0).parse(datos.get("stockInicial") || 0);
    const clientId = parseClientId(datos.get("clientId"));
    if (!clientId.ok) return { error: "Identificador inválido." };

    // Límite del plan (se lee con la conexión de plataforma: planes no es por tienda)
    const [plan] = tienda.planId
      ? await db().select().from(schema.planes).where(eq(schema.planes.id, tienda.planId))
      : [];

    const limites = limitesDe(tienda, plan);

    productoId = await conTienda(tienda.id, async (tx) => {
      return createOnce({
        clientId: clientId.id,
        exists: async (id) => {
          const [row] = await tx.select({ id: schema.productos.id }).from(schema.productos).where(eq(schema.productos.id, id));
          return row != null;
        },
        insert: async (id) => {
          if (limites.productos != null) {
            const [{ total }] = await tx.select({ total: count() }).from(schema.productos);
            if (total >= limites.productos) {
              throw new Error(
                tienda.estado === "prueba"
                  ? `La prueba gratis permite ${limites.productos} productos. Elige un plan para agregar más.`
                  : `Tu plan ${plan?.nombre ?? ""} permite ${limites.productos} productos. Mejora tu plan para agregar más.`,
              );
            }
          }
          const [producto] = await tx
            .insert(schema.productos)
            .values({
              id: id ?? undefined,
              tiendaId: tienda.id,
              nombre: p.data.nombre,
              slug: await slugLibre(tx, p.data.nombre),
              descripcion: p.data.descripcion,
              marca: p.data.marca,
              categoriaId: await categoriaId(tx, tienda.id, p.data.categoria),
              atributos: p.data.atributos,
              publicado: p.data.publicado,
              visibleEnBuscador: p.data.visibleEnBuscador,
              mostrarPrecioPublico: p.data.mostrarPrecioPublico,
              mostrarStockPublico: p.data.mostrarStockPublico,
              promo: p.data.promo,
              ofertaHasta: p.data.ofertaHasta,
            })
            .onConflictDoNothing({ target: schema.productos.id })
            .returning({ id: schema.productos.id });
          if (!producto) return null;

          const [variante] = await tx
            .insert(schema.variantes)
            .values({
              tiendaId: tienda.id,
              productoId: producto.id,
              nombre: v.data.nombreVariante ?? "Única",
              sku: v.data.sku,
              codigoBarras: v.data.codigoBarras,
              precio: String(v.data.precio),
              precioOferta: v.data.precioOferta != null ? String(v.data.precioOferta) : null,
              costo: v.data.costo != null ? String(v.data.costo) : null,
              stockMinimo: v.data.stockMinimo,
              atributos: v.data.atributosVariante,
            })
            .returning({ id: schema.variantes.id });

          if (stockInicial > 0) {
            await tx.insert(schema.movimientosInventario).values({
              tiendaId: tienda.id,
              varianteId: variante.id,
              tipo: "entrada",
              cantidad: stockInicial,
              costoUnitario: v.data.costo != null ? String(v.data.costo) : null,
              nota: "Stock inicial",
              usuarioId: usuario.id,
            });
          }

          await guardarImagenes(tx, tienda.id, producto.id, datos.getAll("imagenes") as File[], limites.imagenesPorProducto);
          return producto.id;
        },
      });
    });
  } catch (e) {
    if (esErrorDeNext(e)) throw e;
    return { error: mensajeDeError(e) };
  }
  revalidatePath(`/panel/${slug}/productos`);
  redirect(`/panel/${slug}/productos/${productoId}`);
}

export async function actualizarProducto(slug: string, productoId: string, _: EstadoAccion, datos: FormData): Promise<EstadoAccion> {
  try {
    const { tienda } = await requireMiembro(slug, rolesForCatalogWrites());
    const p = esquemaProducto(getCountryConfig(tienda.pais).timeZone).safeParse(leer(datos));
    if (!p.success) return { error: p.error.issues[0].message };
    await conTienda(tienda.id, async (tx) => {
      await tx
        .update(schema.productos)
        .set({
          nombre: p.data.nombre,
          slug: await slugLibre(tx, p.data.nombre, productoId),
          descripcion: p.data.descripcion ?? null,
          marca: p.data.marca ?? null,
          categoriaId: await categoriaId(tx, tienda.id, p.data.categoria),
          atributos: p.data.atributos,
          publicado: p.data.publicado,
          visibleEnBuscador: p.data.visibleEnBuscador,
          mostrarPrecioPublico: p.data.mostrarPrecioPublico,
          mostrarStockPublico: p.data.mostrarStockPublico,
          promo: p.data.promo ?? null,
          ofertaHasta: p.data.ofertaHasta ?? null,
          updatedAt: new Date(),
        })
        .where(eq(schema.productos.id, productoId));
    });
  } catch (e) {
    if (esErrorDeNext(e)) throw e;
    return { error: mensajeDeError(e) };
  }
  revalidatePath(`/panel/${slug}/productos`);
  return { ok: "Producto guardado." };
}

export async function eliminarProducto(slug: string, productoId: string, _: EstadoAccion): Promise<EstadoAccion> {
  try {
    const { tienda } = await requireMiembro(slug, ["dueno"]);
    const claves = await conTienda(tienda.id, async (tx) => {
      const imgs = await tx.select({ clave: schema.imagenesProducto.clave }).from(schema.imagenesProducto).where(eq(schema.imagenesProducto.productoId, productoId));
      await tx.delete(schema.productos).where(eq(schema.productos.id, productoId));
      return imgs.map((i) => i.clave);
    });
    await Promise.allSettled(claves.map((c) => borrarObjeto(BUCKET_PRODUCTOS(), c)));
  } catch (e) {
    if (esErrorDeNext(e)) throw e;
    return { error: productDeletionError(e) };
  }
  revalidatePath(`/panel/${slug}/productos`);
  redirect(`/panel/${slug}/productos`);
}

export async function guardarVariante(slug: string, productoId: string, varianteId: string | null, _: EstadoAccion, datos: FormData): Promise<EstadoAccion> {
  try {
    const { tienda, usuario, rol } = await requireMiembro(slug, rolesForCatalogWrites());
    if (!varianteId) {
      exigirPlanVigente(tienda);
      await frenarRafagas(usuario.id);
    }
    const v = esquemaVariante.safeParse(leer(datos));
    if (!v.success) return { error: v.error.issues[0].message };
    const valores = {
      nombre: v.data.nombreVariante ?? "Única",
      sku: v.data.sku ?? null,
      codigoBarras: v.data.codigoBarras ?? null,
      precio: String(v.data.precio),
      precioOferta: v.data.precioOferta != null ? String(v.data.precioOferta) : null,
      costo: v.data.costo != null ? String(v.data.costo) : null,
      stockMinimo: v.data.stockMinimo,
      atributos: v.data.atributosVariante,
      // El formulario de edición manda un "off" oculto más el checkbox ("on") si está marcado.
      activa: datos.getAll("activa").length === 0 || datos.getAll("activa").includes("on"),
    };
    const valoresActualizar = variantValuesForUpdate(rol, valores);
    const clientId = parseClientId(varianteId ? null : datos.get("clientId"));
    if (!clientId.ok) return { error: "Identificador inválido." };
    await conTienda(tienda.id, async (tx) => {
      if (varianteId) {
        await tx
          .update(schema.variantes)
          .set(valoresActualizar)
          .where(and(eq(schema.variantes.id, varianteId), eq(schema.variantes.productoId, productoId)));
      } else {
        await createOnce({
          clientId: clientId.id,
          exists: async (id) => {
            const [row] = await tx
              .select({ id: schema.variantes.id })
              .from(schema.variantes)
              .where(and(eq(schema.variantes.id, id), eq(schema.variantes.productoId, productoId)));
            return row != null;
          },
          insert: async (id) => {
            const { variantesPorProducto } = limitesDe(tienda);
            const [{ total }] = await tx.select({ total: count() }).from(schema.variantes).where(eq(schema.variantes.productoId, productoId));
            if (total >= variantesPorProducto) throw new Error(`Máximo ${variantesPorProducto} variantes por producto en tu plan.`);
            const [row] = await tx
              .insert(schema.variantes)
              .values({ ...valores, id: id ?? undefined, tiendaId: tienda.id, productoId })
              .onConflictDoNothing({ target: schema.variantes.id })
              .returning({ id: schema.variantes.id });
            return row?.id ?? null;
          },
        });
      }
    });
  } catch (e) {
    if (esErrorDeNext(e)) throw e;
    return { error: mensajeDeError(e) };
  }
  revalidatePath(`/panel/${slug}/productos/${productoId}`);
  return { ok: varianteId ? "Variante guardada." : "Variante agregada." };
}

export async function subirImagenes(slug: string, productoId: string, _: EstadoAccion, datos: FormData): Promise<EstadoAccion> {
  try {
    const { tienda, usuario } = await requireMiembro(slug, rolesForCatalogWrites());
    exigirPlanVigente(tienda);
    await frenarRafagas(usuario.id);
    const archivos = (datos.getAll("imagenes") as File[]).filter((a) => a.size > 0);
    if (archivos.length === 0) return { error: "Elige al menos una imagen." };
    await conTienda(tienda.id, async (tx) => {
      // Confirma que el producto es de esta tienda (RLS) antes de subir.
      const [p] = await tx.select({ id: schema.productos.id }).from(schema.productos).where(eq(schema.productos.id, productoId));
      if (!p) throw new Error("Producto no encontrado.");
      await guardarImagenes(tx, tienda.id, productoId, archivos, limitesDe(tienda).imagenesPorProducto);
    });
  } catch (e) {
    if (esErrorDeNext(e)) throw e;
    return { error: mensajeDeError(e) };
  }
  revalidatePath(`/panel/${slug}/productos/${productoId}`);
  return { ok: "Imágenes subidas." };
}

export async function borrarImagen(slug: string, productoId: string, imagenId: string, _: EstadoAccion): Promise<EstadoAccion> {
  try {
    const { tienda } = await requireMiembro(slug, rolesForCatalogWrites());
    const clave = await conTienda(tienda.id, async (tx) => {
      const [img] = await tx
        .delete(schema.imagenesProducto)
        .where(and(eq(schema.imagenesProducto.id, imagenId), eq(schema.imagenesProducto.productoId, productoId)))
        .returning({ clave: schema.imagenesProducto.clave });
      if (img) await marcarProductoCambiado(tx, productoId);
      return img?.clave;
    });
    if (clave) await borrarObjeto(BUCKET_PRODUCTOS(), clave);
  } catch (e) {
    if (esErrorDeNext(e)) throw e;
    return { error: mensajeDeError(e) };
  }
  revalidatePath(`/panel/${slug}/productos/${productoId}`);
  return { ok: "Imagen borrada." };
}
