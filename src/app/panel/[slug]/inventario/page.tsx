import Link from "next/link";
import { and, desc, eq, lte } from "drizzle-orm";
import { conTienda, db, schema } from "@/db";
import { requireMiembro } from "@/lib/acceso";
import { getCountryConfig } from "@/lib/countries";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const { movimientosInventario: m, variantes: v, productos: p, stockVariantes: s } = schema;

const etiquetaTipo = {
  entrada: { texto: "Entrada", variante: "success" },
  salida: { texto: "Salida", variante: "secondary" },
  ajuste: { texto: "Ajuste", variante: "outline" },
  venta: { texto: "Venta", variante: "default" },
  devolucion: { texto: "Devolución", variante: "success" },
} as const;

export default async function Inventario({ params }: PageProps<"/panel/[slug]/inventario">) {
  const { slug } = await params;
  const { tienda } = await requireMiembro(slug, ["dueno", "empleado", "almacen"]);

  // Datos de la tienda (con RLS) y nombres de usuario (fuera de RLS) en paralelo.
  const [{ bajos, movimientos }, usuarios] = await Promise.all([
  conTienda(tienda.id, async (tx) => {
    const bajos = await tx
      .select({ productoId: p.id, producto: p.nombre, variante: v.nombre, stock: s.stock, minimo: v.stockMinimo })
      .from(v)
      .innerJoin(p, eq(p.id, v.productoId))
      .innerJoin(s, eq(s.varianteId, v.id))
      .where(and(eq(v.activa, true), lte(s.stock, v.stockMinimo)))
      .orderBy(s.stock)
      .limit(50);
    const movimientos = await tx
      .select({
        id: m.id,
        tipo: m.tipo,
        cantidad: m.cantidad,
        nota: m.nota,
        fecha: m.createdAt,
        usuarioId: m.usuarioId,
        productoId: p.id,
        producto: p.nombre,
        variante: v.nombre,
      })
      .from(m)
      .innerJoin(v, eq(v.id, m.varianteId))
      .innerJoin(p, eq(p.id, v.productoId))
      .orderBy(desc(m.createdAt))
      .limit(100);
    return { bajos, movimientos };
  }),
    // Los nombres de usuario están fuera del alcance de RLS: se leen con la conexión de plataforma,
    // filtrando explícitamente por esta tienda.
    db()
      .selectDistinct({ id: schema.user.id, name: schema.user.name })
      .from(m)
      .innerJoin(schema.user, eq(schema.user.id, m.usuarioId))
      .where(eq(m.tiendaId, tienda.id)),
  ]);
  const nombre = new Map(usuarios.map((u) => [u.id, u.name]));
  const fmt = new Intl.DateTimeFormat("es-PE", { dateStyle: "short", timeStyle: "short", timeZone: getCountryConfig(tienda.pais).timeZone });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Inventario</h1>

      <Card>
        <CardHeader>
          <CardTitle>Por reponer</CardTitle>
        </CardHeader>
        <CardContent>
          {bajos.length === 0 ? (
            <p className="text-muted-foreground text-sm">Todo en orden: nada está por debajo del stock mínimo.</p>
          ) : (
            <ul className="divide-y">
              {bajos.map((b, i) => (
                <li key={i} className="flex items-center justify-between gap-3 text-sm">
                  <Link
                    href={`/panel/${slug}/productos/${b.productoId}`}
                    className="block min-h-11 min-w-0 flex-1 py-3 hover:underline"
                  >
                    {b.producto} {b.variante !== "Única" && <span className="text-muted-foreground">({b.variante})</span>}
                  </Link>
                  <span className="shrink-0 tabular-nums">
                    <Badge variant={b.stock <= 0 ? "destructive" : "warning"}>{b.stock}</Badge>{" "}
                    <span className="text-muted-foreground text-xs">mín. {b.minimo}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Últimos movimientos</CardTitle>
        </CardHeader>
        <CardContent>
          {movimientos.length === 0 ? (
            <p className="text-muted-foreground text-sm">Aún no hay movimientos. Se registran desde cada producto.</p>
          ) : (
            <>
            {/* Móvil: una tarjeta por movimiento en lugar de tabla de 6 columnas. */}
            <ul className="divide-y md:hidden">
              {movimientos.map((x) => (
                <li key={x.id} className="space-y-1 py-3 text-sm">
                  <div className="flex items-start justify-between gap-3">
                    <Link href={`/panel/${slug}/productos/${x.productoId}`} className="min-w-0 font-medium hover:underline">
                      {x.producto}
                      {x.variante !== "Única" && <span className="text-muted-foreground font-normal"> ({x.variante})</span>}
                    </Link>
                    <span className="shrink-0 font-semibold tabular-nums">{x.cantidad > 0 ? `+${x.cantidad}` : x.cantidad}</span>
                  </div>
                  <div className="text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                    <Badge variant={etiquetaTipo[x.tipo].variante}>{etiquetaTipo[x.tipo].texto}</Badge>
                    <span>{fmt.format(x.fecha)}</span>
                    {x.usuarioId && nombre.get(x.usuarioId) && <span>· {nombre.get(x.usuarioId)}</span>}
                  </div>
                  {x.nota && <p className="text-muted-foreground text-xs break-words">{x.nota}</p>}
                </li>
              ))}
            </ul>
            <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Producto</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead className="text-right">Cantidad</TableHead>
                  <TableHead>Usuario</TableHead>
                  <TableHead>Nota</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {movimientos.map((x) => (
                  <TableRow key={x.id}>
                    <TableCell className="whitespace-nowrap">{fmt.format(x.fecha)}</TableCell>
                    <TableCell>
                      <Link href={`/panel/${slug}/productos/${x.productoId}`} className="hover:underline">
                        {x.producto}
                      </Link>
                      {x.variante !== "Única" && <span className="text-muted-foreground"> ({x.variante})</span>}
                    </TableCell>
                    <TableCell>
                      <Badge variant={etiquetaTipo[x.tipo].variante}>{etiquetaTipo[x.tipo].texto}</Badge>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{x.cantidad > 0 ? `+${x.cantidad}` : x.cantidad}</TableCell>
                    <TableCell className="text-muted-foreground">{x.usuarioId ? (nombre.get(x.usuarioId) ?? "-") : "-"}</TableCell>
                    <TableCell className="text-muted-foreground max-w-48 truncate">{x.nota}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
