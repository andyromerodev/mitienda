import type { Metadata } from "next";
import { desc, eq, inArray, sql } from "drizzle-orm";
import { MessageCircle } from "lucide-react";
import { conTienda, schema } from "@/db";
import { requireMiembro } from "@/lib/acceso";
import { getCountryConfig } from "@/lib/countries";
import { enlaceWhatsapp } from "@/lib/whatsapp";
import { METODOS_PAGO, etiquetaMetodoPago } from "@/lib/metodos-pago";
import { formatoMoneda } from "@/lib/utils";
import { Formulario } from "@/components/formulario";
import { Selector } from "@/components/ui/selector";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { anularPedido, confirmarPedido } from "./acciones";

export const metadata: Metadata = { title: "Pedidos" };

const { ventas: v, ventaItems: vi } = schema;

const etiquetaEstado = {
  pendiente: { texto: "Pendiente", variante: "default" },
  pagada: { texto: "Confirmado", variante: "success" },
  anulada: { texto: "Anulado", variante: "outline" },
} as const;

const METODOS = METODOS_PAGO.map(({ valor, etiqueta }) => ({ valor, etiqueta }));


export default async function Pedidos({ params }: PageProps<"/panel/[slug]/pedidos">) {
  const { slug } = await params;
  const { tienda } = await requireMiembro(slug);
  const fechaHora = new Intl.DateTimeFormat("es-PE", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: getCountryConfig(tienda.pais).timeZone,
  });

  const { pedidos, items } = await conTienda(tienda.id, async (tx) => {
    const pedidos = await tx
      .select({
        id: v.id,
        numero: v.numero,
        estado: v.estado,
        fecha: v.createdAt,
        cliente: v.clienteNombre,
        telefono: v.clienteTelefono,
        entrega: v.entrega,
        direccion: v.direccion,
        nota: v.nota,
        total: v.total,
        metodoPago: v.metodoPago,
      })
      .from(v)
      .where(eq(v.canal, "whatsapp"))
      // Pendientes primero; dentro de cada grupo, lo más reciente arriba.
      .orderBy(sql`(${v.estado} = 'pendiente') desc`, desc(v.createdAt))
      .limit(100);
    const items = pedidos.length
      ? await tx
          .select({ ventaId: vi.ventaId, descripcion: vi.descripcion, cantidad: vi.cantidad, precio: vi.precioUnitario })
          .from(vi)
          .where(inArray(vi.ventaId, pedidos.map((p) => p.id)))
      : [];
    return { pedidos, items };
  });

  const pendientes = pedidos.filter((p) => p.estado === "pendiente").length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Pedidos</h1>
        <p className="text-muted-foreground text-sm">
          Pedidos que tus clientes armaron en tu vitrina y te enviaron por WhatsApp.
          {pendientes > 0 && ` Tienes ${pendientes} ${pendientes === 1 ? "pendiente" : "pendientes"}.`}
        </p>
      </div>

      {pedidos.length === 0 ? (
        <Card>
          <CardContent className="text-muted-foreground py-10 text-center text-sm">
            Aún no tienes pedidos. Cuando un cliente use “Agregar al pedido” en tu vitrina y lo envíe, aparecerá aquí.
          </CardContent>
        </Card>
      ) : (
        <ul className="space-y-4">
          {pedidos.map((p) => {
            const estado = etiquetaEstado[p.estado];
            const lineas = items.filter((i) => i.ventaId === p.id);
            return (
              <li key={p.id}>
                <Card>
                  <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <CardTitle className="text-base">
                        Pedido #{p.numero} · {p.cliente ?? "Sin nombre"}
                      </CardTitle>
                      <p className="text-muted-foreground text-sm">{fechaHora.format(p.fecha)}</p>
                    </div>
                    <Badge variant={estado.variante}>{estado.texto}</Badge>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <ul className="divide-y text-sm">
                      {lineas.map((l, i) => (
                        <li key={i} className="flex justify-between gap-3 py-1.5">
                          <span className="min-w-0 break-words">
                            {l.cantidad} × {l.descripcion}
                          </span>
                          <span className="shrink-0 tabular-nums">
                            {formatoMoneda((Math.round(Number(l.precio) * 100) * l.cantidad) / 100, tienda.moneda)}
                          </span>
                        </li>
                      ))}
                      <li className="flex justify-between gap-3 py-1.5 font-semibold">
                        <span>Total</span>
                        <span className="tabular-nums">{formatoMoneda(p.total, tienda.moneda)}</span>
                      </li>
                    </ul>
                    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
                      <dt className="text-muted-foreground">Entrega</dt>
                      <dd className="min-w-0 break-words">
                        {p.entrega === "delivery" ? `Delivery a ${p.direccion ?? "-"}` : "Recojo en tienda"}
                      </dd>
                      {p.telefono && (
                        <>
                          <dt className="text-muted-foreground">Teléfono</dt>
                          <dd>{p.telefono}</dd>
                        </>
                      )}
                      {p.estado === "pagada" && p.metodoPago && (
                        <>
                          <dt className="text-muted-foreground">Pago</dt>
                          <dd>{etiquetaMetodoPago(p.metodoPago)}</dd>
                        </>
                      )}
                      {p.nota && (
                        <>
                          <dt className="text-muted-foreground">Nota</dt>
                          <dd className="min-w-0 break-words whitespace-pre-line">{p.nota}</dd>
                        </>
                      )}
                    </dl>
                    <div className="flex flex-wrap items-start gap-3">
                      {p.telefono && (
                        <a
                          href={enlaceWhatsapp(p.telefono, `Hola ${p.cliente ?? ""}, te escribimos de ${tienda.nombre} por tu pedido #${p.numero}.`)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-h-11 items-center gap-2 rounded-md border border-green-700 px-4 text-sm font-medium text-green-800 hover:bg-green-50 md:min-h-9 dark:text-green-400 dark:hover:bg-green-950"
                        >
                          <MessageCircle className="size-4" aria-hidden /> Escribir al cliente
                        </a>
                      )}
                    </div>
                    {p.estado === "pendiente" && (
                      <div className="grid gap-4 border-t pt-4 sm:grid-cols-[1fr_auto] sm:items-end">
                        <Formulario
                          action={confirmarPedido.bind(null, slug, p.id)}
                          boton="Confirmar"
                          enviando="Confirmando…"
                          confirmar={`¿Confirmar el pedido #${p.numero}?`}
                          detalleConfirmar="Se marcará como pagado y se descontará el stock."
                          className="flex flex-wrap items-end gap-3 space-y-0"
                        >
                          <div className="w-full space-y-2 sm:w-48">
                            <span className="text-sm font-medium">Cómo te pagaron</span>
                            <Selector name="metodoPago" opciones={METODOS} defaultValue="efectivo" aria-label="Cómo te pagaron" />
                          </div>
                        </Formulario>
                        <Formulario
                          action={anularPedido.bind(null, slug, p.id)}
                          boton="Anular"
                          variante="outline"
                          enviando="Anulando…"
                          confirmar={`¿Anular el pedido #${p.numero}?`}
                          detalleConfirmar="El pedido quedará anulado. No se toca el stock."
                        >
                          {null}
                        </Formulario>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
