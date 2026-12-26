import type { Metadata } from "next";
import Link from "next/link";
import { and, asc, desc, gte, inArray, lt, ne } from "drizzle-orm";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { conTienda, db, schema } from "@/db";
import { requireMiembro } from "@/lib/acceso";
import { esFechaValida, startOfDayInTimeZone, sumarDias, todayInTimeZone } from "@/lib/fechas";
import { getCountryConfig } from "@/lib/countries";
import { METODOS_PAGO } from "@/lib/metodos-pago";
import { cn, formatoMoneda } from "@/lib/utils";
import { PestanasCaja } from "@/components/caja/pestanas-caja";
import { FilaVenta, type VentaLista } from "@/components/caja/fila-venta";

export const metadata: Metadata = { title: "Ventas" };

const { ventas: v, ventaItems: vi } = schema;

export default async function PaginaVentas({ params, searchParams }: PageProps<"/panel/[slug]/caja/ventas">) {
  const { slug } = await params;
  const { fecha: fechaParam } = await searchParams;
  const { tienda, usuario, rol } = await requireMiembro(slug);

  const { timeZone } = getCountryConfig(tienda.pais);
  const hoy = todayInTimeZone(timeZone);
  const fecha = typeof fechaParam === "string" && esFechaValida(fechaParam) && fechaParam <= hoy ? fechaParam : hoy;
  const desde = startOfDayInTimeZone(fecha, timeZone);
  const hasta = startOfDayInTimeZone(sumarDias(fecha, 1), timeZone);

  const { filas, items } = await conTienda(tienda.id, async (tx) => {
    // Los pedidos pendientes de WhatsApp se ven en su propia sección; aquí solo lo cobrado o anulado.
    const filas = await tx
      .select()
      .from(v)
      .where(and(gte(v.createdAt, desde), lt(v.createdAt, hasta), ne(v.estado, "pendiente")))
      .orderBy(desc(v.createdAt))
      .limit(500);
    const items = filas.length
      ? await tx
          .select()
          .from(vi)
          .where(
            inArray(
              vi.ventaId,
              filas.map((f) => f.id),
            ),
          )
          .orderBy(asc(vi.descripcion))
      : [];
    return { filas, items };
  });

  // Los nombres de usuario están fuera del alcance de RLS; se leen aparte.
  const ids = [...new Set(filas.flatMap((f) => [f.usuarioId, f.anuladaPor]).filter((x): x is string => !!x))];
  const usuarios = ids.length
    ? await db().select({ id: schema.user.id, name: schema.user.name }).from(schema.user).where(inArray(schema.user.id, ids))
    : [];
  const nombre = new Map(usuarios.map((u) => [u.id, u.name]));

  const pagadas = filas.filter((f) => f.estado === "pagada");
  const totalCts = pagadas.reduce((s, f) => s + Math.round(Number(f.total) * 100), 0);
  const porMetodo = METODOS_PAGO.map((m) => ({
    ...m,
    total: pagadas.filter((f) => f.metodoPago === m.valor).reduce((s, f) => s + Math.round(Number(f.total) * 100), 0) / 100,
  })).filter((m) => m.total > 0);
  const anuladas = filas.length - pagadas.length;

  const inicioHoy = startOfDayInTimeZone(hoy, timeZone);
  const lista: VentaLista[] = filas.map((f) => ({
    id: f.id,
    numero: f.numero,
    estado: f.estado,
    canal: f.canal,
    metodoPago: f.metodoPago,
    total: f.total,
    clienteNombre: f.clienteNombre,
    fecha: f.createdAt.toISOString(),
    vendedor: f.usuarioId ? (nombre.get(f.usuarioId) ?? null) : null,
    anuladaPor: f.anuladaPor ? (nombre.get(f.anuladaPor) ?? null) : null,
    items: items
      .filter((i) => i.ventaId === f.id)
      .map((i) => ({ id: i.id, descripcion: i.descripcion, cantidad: i.cantidad, precio: i.precioUnitario })),
    puedeAnular: f.estado === "pagada" && (rol === "dueno" || (f.usuarioId === usuario.id && f.createdAt >= inicioHoy)),
  }));

  const etiquetaFecha =
    fecha === hoy
      ? "Hoy"
      : fecha === sumarDias(hoy, -1)
        ? "Ayer"
        : new Intl.DateTimeFormat("es-PE", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${fecha}T12:00:00Z`));

  const base = `/panel/${slug}/caja/ventas`;
  const claseFlecha =
    "focus-visible:ring-ring/50 hover:bg-muted inline-flex size-11 items-center justify-center rounded-md border outline-none focus-visible:ring-[3px] md:size-9";

  return (
    <div className="space-y-4">
      <PestanasCaja slug={slug} />

      <div className="flex items-center gap-2">
        <Link href={`${base}?fecha=${sumarDias(fecha, -1)}`} className={claseFlecha} aria-label="Día anterior">
          <ChevronLeft className="size-4" aria-hidden />
        </Link>
        <p className="min-w-0 flex-1 text-center font-medium capitalize first-letter:uppercase sm:flex-none sm:px-2">{etiquetaFecha}</p>
        {fecha < hoy ? (
          <Link href={`${base}?fecha=${sumarDias(fecha, 1)}`} className={claseFlecha} aria-label="Día siguiente">
            <ChevronRight className="size-4" aria-hidden />
          </Link>
        ) : (
          <span className={cn(claseFlecha, "pointer-events-none opacity-40")} aria-hidden>
            <ChevronRight className="size-4" />
          </span>
        )}
        {fecha !== hoy && (
          <Link href={base} className="text-muted-foreground hover:text-foreground ml-1 text-sm underline-offset-2 hover:underline">
            Ir a hoy
          </Link>
        )}
      </div>

      <dl className="grid grid-cols-2 gap-2 md:grid-cols-4">
        <Dato titulo="Total cobrado" valor={formatoMoneda(totalCts / 100, tienda.moneda)} destacado />
        <Dato titulo="Ventas" valor={String(pagadas.length)} />
        <Dato titulo="Ticket promedio" valor={pagadas.length ? formatoMoneda(totalCts / 100 / pagadas.length, tienda.moneda) : "—"} />
        <Dato titulo="Anuladas" valor={String(anuladas)} />
      </dl>

      {porMetodo.length > 0 && (
        <ul className="flex flex-wrap gap-2 text-sm" aria-label="Total por método de pago">
          {porMetodo.map((m) => (
            <li key={m.valor} className="bg-secondary rounded-full px-3 py-1">
              {m.etiqueta}: <strong className="tabular-nums">{formatoMoneda(m.total, tienda.moneda)}</strong>
            </li>
          ))}
        </ul>
      )}

      {lista.length === 0 ? (
        <div className="rounded-lg border border-dashed p-8 text-center">
          <p className="font-medium">{fecha === hoy ? "Todavía no hay ventas hoy" : "No hubo ventas ese día"}</p>
          {fecha === hoy && (
            <Link href={`/panel/${slug}/caja`} className="text-muted-foreground text-sm underline underline-offset-2">
              Ir a cobrar
            </Link>
          )}
        </div>
      ) : (
        <ul className="divide-y rounded-lg border">
          {lista.map((venta) => (
            <FilaVenta key={venta.id} slug={slug} venta={venta} moneda={tienda.moneda} timeZone={timeZone} />
          ))}
        </ul>
      )}
      {filas.length === 500 && <p className="text-muted-foreground text-center text-xs">Se muestran las últimas 500 ventas del día.</p>}
    </div>
  );
}

function Dato({ titulo, valor, destacado }: { titulo: string; valor: string; destacado?: boolean }) {
  return (
    <div className={cn("rounded-lg border p-3", destacado && "bg-secondary")}>
      <dt className="text-muted-foreground text-xs">{titulo}</dt>
      <dd className={cn("font-semibold tabular-nums", destacado ? "text-xl" : "text-lg")}>{valor}</dd>
    </div>
  );
}
