import { desc, eq, sql } from "drizzle-orm";
import { conTienda, db, schema } from "@/db";
import { ErrorApi, ejecutarAccion, json, leerFormulario, miembroApi, ruta } from "@/lib/api-app";
import { registrarMovimiento } from "@/app/panel/[slug]/inventario/acciones";
import { projectVariantMovements } from "@/features/store-membership/domain/cost-visibility";

const { movimientosInventario: m, variantes: v, productos: p, stockVariantes: s } = schema;

type Ctx = { params: Promise<{ slug: string; id: string }> };

const UUID = /^[0-9a-f-]{36}$/i;

/** GET → variante con su stock y sus últimos 30 movimientos. */
export const GET = ruta(async (req, { params }: Ctx) => {
  const { slug, id } = await params;
  const { tienda, rol } = await miembroApi(req, slug);
  if (!UUID.test(id)) throw new ErrorApi(404, "Variante no encontrada.");

  const datos = await conTienda(tienda.id, async (tx) => {
    const [variante] = await tx
      .select({
        varianteId: v.id,
        variante: v.nombre,
        sku: v.sku,
        productoId: p.id,
        producto: p.nombre,
        stock: sql<number>`coalesce(${s.stock}, 0)::int`,
        stockMinimo: v.stockMinimo,
        costo: v.costo,
      })
      .from(v)
      .innerJoin(p, eq(p.id, v.productoId))
      .leftJoin(s, eq(s.varianteId, v.id))
      .where(eq(v.id, id))
      .limit(1);
    if (!variante) return null;
    const movimientos = await tx
      .select({ id: m.id, tipo: m.tipo, cantidad: m.cantidad, costoUnitario: m.costoUnitario, nota: m.nota, fecha: m.createdAt, usuarioId: m.usuarioId })
      .from(m)
      .where(eq(m.varianteId, id))
      .orderBy(desc(m.createdAt))
      .limit(30);
    return { variante, movimientos };
  });
  if (!datos) throw new ErrorApi(404, "Variante no encontrada.");

  // Nombres de usuario: fuera de RLS, con la conexión de plataforma y solo los ids ya filtrados por tienda.
  const ids = [...new Set(datos.movimientos.map((x) => x.usuarioId).filter((x): x is string => !!x))];
  const usuarios = ids.length
    ? await db()
        .select({ id: schema.user.id, name: schema.user.name })
        .from(schema.user)
        .where(sql`${schema.user.id} in ${ids}`)
    : [];
  const nombre = new Map(usuarios.map((u) => [u.id, u.name]));

  const movimientos = datos.movimientos.map(({ usuarioId, ...x }) => ({
    ...x,
    usuario: usuarioId ? (nombre.get(usuarioId) ?? null) : null,
  }));

  return json(projectVariantMovements(rol, datos.variante, movimientos));
});

/** POST { tipo, cantidad, costoUnitario?, nota? } → registrarMovimiento (misma lógica que la web). */
export const POST = ruta(async (req, { params }: Ctx) => {
  const { slug, id } = await params;
  await miembroApi(req, slug);
  const datos = await leerFormulario(req);
  return ejecutarAccion(() => registrarMovimiento(slug, id, undefined, datos));
});
