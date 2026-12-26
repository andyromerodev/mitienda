"use client";

import { useState, useTransition } from "react";
import { ChevronDown, Loader2, Undo2 } from "lucide-react";
import { anularVentaAccion } from "@/app/panel/[slug]/caja/acciones";
import { etiquetaMetodoPago } from "@/lib/metodos-pago";
import { cn, formatoMoneda } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DialogoConfirmar } from "@/components/ui/dialogo-confirmar";

export type VentaLista = {
  id: string;
  numero: number;
  estado: "pendiente" | "pagada" | "anulada";
  canal: "mostrador" | "web" | "whatsapp";
  metodoPago: string | null;
  total: string;
  clienteNombre: string | null;
  fecha: string;
  vendedor: string | null;
  anuladaPor: string | null;
  items: { id: string; descripcion: string; cantidad: number; precio: string }[];
  puedeAnular: boolean;
};


export function FilaVenta({ slug, venta, moneda, timeZone }: { slug: string; venta: VentaLista; moneda: string; timeZone: string }) {
  const hora = new Intl.DateTimeFormat("es-PE", { timeStyle: "short", timeZone });
  const [abierta, setAbierta] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const [mensaje, setMensaje] = useState<{ error?: string; ok?: string } | null>(null);
  const [anulando, iniciar] = useTransition();
  const anulada = venta.estado === "anulada";
  const unidades = venta.items.reduce((s, i) => s + i.cantidad, 0);

  return (
    <li>
      <button
        type="button"
        onClick={() => setAbierta((a) => !a)}
        aria-expanded={abierta}
        className="hover:bg-muted/50 focus-visible:ring-ring/50 flex min-h-14 w-full items-center gap-3 px-3 py-2 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-inset"
      >
        <span className="text-muted-foreground w-16 shrink-0 text-xs whitespace-nowrap tabular-nums">{hora.format(new Date(venta.fecha))}</span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm font-medium">
            #{venta.numero}
            <span className="text-muted-foreground font-normal">
              {unidades} {unidades === 1 ? "producto" : "productos"}
            </span>
            {venta.canal === "whatsapp" && <Badge variant="outline">WhatsApp</Badge>}
            {anulada && <Badge variant="destructive">Anulada</Badge>}
          </span>
          <span className="text-muted-foreground block truncate text-xs">
            {etiquetaMetodoPago(venta.metodoPago)}
            {venta.clienteNombre && ` · ${venta.clienteNombre}`}
          </span>
        </span>
        <span className={cn("shrink-0 font-semibold tabular-nums", anulada && "text-muted-foreground line-through")}>{formatoMoneda(venta.total, moneda)}</span>
        <ChevronDown className={cn("text-muted-foreground size-4 shrink-0 transition-transform", abierta && "rotate-180")} aria-hidden />
      </button>

      {abierta && (
        <div className="bg-muted/30 space-y-3 px-3 pt-1 pb-3 text-sm">
          <ul className="space-y-1">
            {venta.items.map((i) => (
              <li key={i.id} className="flex justify-between gap-3">
                <span className="min-w-0">
                  <span className="tabular-nums">{i.cantidad} ×</span> {i.descripcion}
                </span>
                <span className="shrink-0 tabular-nums">{formatoMoneda((Math.round(Number(i.precio) * 100) * i.cantidad) / 100, moneda)}</span>
              </li>
            ))}
          </ul>
          <p className="text-muted-foreground text-xs">
            {venta.vendedor ? `Registró: ${venta.vendedor}` : venta.canal === "whatsapp" ? "Pedido de la vitrina" : null}
            {anulada && venta.anuladaPor && ` · Anuló: ${venta.anuladaPor}`}
          </p>
          {mensaje?.error && (
            <p role="alert" className="text-destructive">
              {mensaje.error}
            </p>
          )}
          {venta.puedeAnular && (
            <Button variant="outline" size="sm" onClick={() => setConfirmar(true)} disabled={anulando}>
              {anulando ? <Loader2 className="animate-spin" aria-hidden /> : <Undo2 aria-hidden />}
              Anular venta
            </Button>
          )}
        </div>
      )}

      <DialogoConfirmar
        abierto={confirmar}
        onAbiertoChange={setConfirmar}
        titulo={`¿Anular la venta #${venta.numero}?`}
        descripcion={`Se devolverán al stock los productos y el total de ${formatoMoneda(venta.total, moneda)} dejará de contar en las ventas. No se puede deshacer.`}
        confirmar="Sí, anular"
        onConfirmar={() =>
          iniciar(async () => {
            const r = await anularVentaAccion(slug, venta.id);
            setMensaje(r);
          })
        }
      />
    </li>
  );
}
