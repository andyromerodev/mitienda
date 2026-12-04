"use client";

import { useState } from "react";
import { ArrowLeft, CheckCircle2, Loader2, MessageCircle, Minus, Plus, ShoppingBag, TicketPercent, Trash2, X, XCircle } from "lucide-react";
import { useAvisoValidacion } from "@/components/aviso-validacion";
import { topeLinea, useCarrito } from "@/components/carrito/contexto";
import { HojaInferior } from "@/components/ui/hoja-inferior";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { crearPedido } from "@/app/tienda/[slug]/acciones";
import { validarCupon } from "@/app/tienda/[slug]/cupon";
import { type DatosCliente, type Entrega, descripcionLinea, mensajePedido } from "@/lib/pedido";
import { enlaceWhatsapp } from "@/lib/whatsapp";
import { cn, formatoMoneda } from "@/lib/utils";

type Paso = "lista" | "datos" | "enviado";

/** Cupón mostrado en el carrito; vale mientras el subtotal no cambie. */
type CuponAplicado = { codigo: string; descripcion: string; descuento: number; subtotal: number };

const DATOS_VACIOS: DatosCliente = { nombre: "", telefono: "", entrega: "recojo", direccion: "", nota: "" };

/** Hoja del pedido: inferior en móvil, panel lateral desde md. */
export function HojaCarrito({ whatsapp }: { whatsapp: string }) {
  const carrito = useCarrito();
  const [paso, setPaso] = useState<Paso>("lista");
  const [datos, setDatos] = useState<DatosCliente>(DATOS_VACIOS);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [numero, setNumero] = useState<number | null>(null);
  const [codigoCupon, setCodigoCupon] = useState("");
  const [cupon, setCupon] = useState<CuponAplicado | null>(null);
  const [errorCupon, setErrorCupon] = useState<string | null>(null);
  const [revisandoCupon, setRevisandoCupon] = useState(false);
  const { burbuja, ...validacion } = useAvisoValidacion();
  if (!carrito) return null;
  const { lineas, total: subtotal, moneda, abierto, setAbierto, cambiarCantidad, quitar, vaciar, slug } = carrito;
  // Si el pedido cambió después de aplicar el cupón, hay que volver a aplicarlo.
  const cuponVigente = cupon && Math.abs(cupon.subtotal - subtotal) < 0.005 ? cupon : null;
  const descuento = cuponVigente?.descuento ?? 0;
  const total = Math.round((subtotal - descuento) * 100) / 100;

  async function aplicarCupon() {
    const codigo = codigoCupon.trim();
    if (!codigo || revisandoCupon) return;
    setRevisandoCupon(true);
    setErrorCupon(null);
    try {
      const r = await validarCupon(slug, { codigo, lineas: lineas.map((l) => ({ varianteId: l.varianteId, cantidad: l.cantidad })) });
      if (r.ok) {
        // El subtotal de la base puede diferir del guardado si cambió un precio: se usa el del carrito para vigencia.
        setCupon({ codigo: r.codigo, descripcion: r.descripcion, descuento: r.descuento, subtotal });
        setCodigoCupon(r.codigo);
      } else {
        setCupon(null);
        setErrorCupon(r.error);
      }
    } catch {
      setErrorCupon("No pudimos revisar el cupón. Revisa tu conexión.");
    }
    setRevisandoCupon(false);
  }

  function quitarCupon() {
    setCupon(null);
    setCodigoCupon("");
    setErrorCupon(null);
  }

  function cambiarAbierto(v: boolean) {
    setAbierto(v);
    if (!v) {
      // Al cerrar, la próxima vez se empieza por la lista (o por la lista vacía tras enviar).
      setPaso("lista");
      setError(null);
    }
  }

  const campo = <K extends keyof DatosCliente>(k: K) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setDatos((d) => ({ ...d, [k]: e.target.value }));

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (enviando || !lineas.length) return;
    setEnviando(true);
    setError(null);
    let r: Awaited<ReturnType<typeof crearPedido>> | null = null;
    try {
      r = await crearPedido(slug, {
        ...datos,
        lineas: lineas.map((l) => ({ varianteId: l.varianteId, cantidad: l.cantidad })),
        cupon: cuponVigente?.codigo,
      });
    } catch {
      r = null; // sin conexión con el servidor: igual se puede pedir por WhatsApp
    }
    if (r && !r.ok && r.corregir) {
      setError(r.error);
      setEnviando(false);
      return;
    }
    const guardado = r?.ok ? r : null;
    // Si se guardó, manda el descuento que calculó el servidor; si no, el que mostró el carrito.
    const cuponMensaje = guardado ? guardado.cupon : cuponVigente && { codigo: cuponVigente.codigo, descuento, subtotal };
    const texto = mensajePedido({
      numero: guardado?.numero ?? null,
      lineas: guardado?.items ?? lineas.map((l) => ({ descripcion: descripcionLinea(l.producto, l.variante), cantidad: l.cantidad, precio: l.precio })),
      total: guardado?.total ?? total,
      datos,
      moneda,
      extras: cuponMensaje
        ? [
            `Subtotal: ${formatoMoneda(cuponMensaje.subtotal, moneda)}`,
            `Cupón ${cuponMensaje.codigo}: −${formatoMoneda(cuponMensaje.descuento, moneda)}`,
          ]
        : [],
    });
    vaciar();
    // Nombre, teléfono y dirección se quedan para el próximo pedido; la nota no.
    setDatos((d) => ({ ...d, nota: "" }));
    quitarCupon();
    setNumero(guardado?.numero ?? null);
    setPaso("enviado");
    setEnviando(false);
    // Navegación directa: window.open después de un await lo bloquea Safari.
    window.location.href = enlaceWhatsapp(whatsapp, texto);
  }

  const titulo = paso === "datos" ? "Tus datos" : paso === "enviado" ? "Pedido enviado" : "Tu pedido";

  return (
    <HojaInferior
      abierta={abierto}
      onAbiertaChange={cambiarAbierto}
      titulo={titulo}
      className="hoja-lateral md:top-0 md:right-0 md:bottom-0 md:left-auto md:h-dvh md:max-h-none md:max-w-md md:rounded-none md:rounded-l-2xl md:border-y-0 md:border-r-0 md:border-l"
    >
      {paso === "enviado" ? (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <CheckCircle2 className="text-success size-12" aria-hidden />
          <p className="text-lg font-semibold">¡Listo! {numero ? `Tu pedido #${numero} se abrió en WhatsApp.` : "Tu pedido se abrió en WhatsApp."}</p>
          <p className="text-muted-foreground text-sm">Envía el mensaje en WhatsApp para que la tienda lo reciba y te confirme.</p>
          <Button variant="outline" onClick={() => cambiarAbierto(false)}>
            Seguir viendo productos
          </Button>
        </div>
      ) : lineas.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-10 text-center">
          <ShoppingBag className="text-muted-foreground size-10" aria-hidden />
          <p className="font-medium">Tu pedido está vacío</p>
          <p className="text-muted-foreground text-sm">Agrega productos desde su ficha con “Agregar al pedido”.</p>
          <Button variant="outline" onClick={() => cambiarAbierto(false)}>
            Ver productos
          </Button>
        </div>
      ) : paso === "lista" ? (
        <div className="space-y-4 pb-2">
          <ul className="divide-y">
            {lineas.map((l) => {
              const tope = topeLinea(l);
              return (
                <li key={l.varianteId} className="flex gap-3 py-3">
                  {l.foto ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={l.foto} alt="" className="bg-muted size-16 shrink-0 rounded-md object-cover" />
                  ) : (
                    <div className="bg-muted size-16 shrink-0 rounded-md" />
                  )}
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="line-clamp-2 text-sm font-medium break-words">{l.producto}</p>
                    {l.variante && <p className="text-muted-foreground text-xs">{l.variante}</p>}
                    <p className="text-sm">
                      {formatoMoneda(l.precio, moneda)}
                      {l.precioAntes && (
                        <s className="text-muted-foreground ml-1.5 text-xs">
                          <span className="sr-only">Antes </span>
                          {formatoMoneda(l.precioAntes, moneda)}
                        </s>
                      )}
                    </p>
                    <div className="flex items-center justify-between gap-2">
                      <div role="group" aria-label={`Cantidad de ${l.producto}`} className="flex items-center rounded-md border">
                        <button
                          type="button"
                          aria-label="Quitar uno"
                          disabled={l.cantidad <= 1}
                          onClick={() => cambiarCantidad(l.varianteId, l.cantidad - 1)}
                          className="hover:bg-muted flex size-11 items-center justify-center rounded-l-md disabled:opacity-40 md:size-9"
                        >
                          <Minus className="size-4" />
                        </button>
                        <span className="w-8 text-center text-sm font-medium tabular-nums" aria-live="polite">
                          {l.cantidad}
                        </span>
                        <button
                          type="button"
                          aria-label="Agregar uno"
                          disabled={l.cantidad >= tope}
                          onClick={() => cambiarCantidad(l.varianteId, l.cantidad + 1)}
                          className="hover:bg-muted flex size-11 items-center justify-center rounded-r-md disabled:opacity-40 md:size-9"
                        >
                          <Plus className="size-4" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => quitar(l.varianteId)}
                        aria-label={`Quitar ${l.producto} del pedido`}
                        className="text-muted-foreground hover:text-destructive hover:bg-muted flex size-11 items-center justify-center rounded-md md:size-9"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </div>
                  <p className="shrink-0 text-sm font-semibold tabular-nums">
                    {formatoMoneda((Math.round(Number(l.precio) * 100) * l.cantidad) / 100, moneda)}
                  </p>
                </li>
              );
            })}
          </ul>
          <div className="space-y-2 border-t pt-3">
            {cuponVigente ? (
              <div className="bg-success/10 flex items-center gap-2 rounded-md px-3 py-2 text-sm">
                <TicketPercent className="text-success size-4 shrink-0" aria-hidden />
                <p className="min-w-0 flex-1">
                  <span className="font-mono font-semibold">{cuponVigente.codigo}</span>{" "}
                  <span className="text-muted-foreground">· {cuponVigente.descripcion}</span>
                </p>
                <button
                  type="button"
                  onClick={quitarCupon}
                  aria-label={`Quitar el cupón ${cuponVigente.codigo}`}
                  className="text-muted-foreground hover:text-foreground -my-2 -mr-2 flex size-11 items-center justify-center rounded-md md:size-9"
                >
                  <X className="size-4" />
                </button>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  aplicarCupon();
                }}
                className="flex gap-2"
              >
                <Label htmlFor="pedido-cupon" className="sr-only">
                  Cupón de descuento
                </Label>
                <Input
                  id="pedido-cupon"
                  value={codigoCupon}
                  onChange={(e) => {
                    setCodigoCupon(e.target.value);
                    setErrorCupon(null);
                  }}
                  placeholder={cupon ? `Vuelve a aplicar ${cupon.codigo}` : "¿Tienes un cupón?"}
                  maxLength={40}
                  autoComplete="off"
                  autoCapitalize="characters"
                  aria-invalid={!!errorCupon}
                  aria-describedby={errorCupon ? "pedido-cupon-error" : undefined}
                  className="font-mono uppercase placeholder:font-sans placeholder:normal-case"
                />
                <Button type="submit" variant="outline" disabled={!codigoCupon.trim() || revisandoCupon} aria-busy={revisandoCupon}>
                  {revisandoCupon ? <Loader2 className="animate-spin" /> : "Aplicar"}
                </Button>
              </form>
            )}
            {errorCupon && (
              <p id="pedido-cupon-error" role="alert" className="text-destructive flex items-center gap-1.5 text-sm">
                <XCircle className="size-4 shrink-0" /> {errorCupon}
              </p>
            )}
          </div>
          <Total total={total} subtotal={subtotal} descuento={cuponVigente && { codigo: cuponVigente.codigo, monto: descuento }} moneda={moneda} />
          <Button className="w-full" size="lg" onClick={() => setPaso("datos")}>
            Continuar
          </Button>
        </div>
      ) : (
        <form onSubmit={enviar} className="relative space-y-4 pb-2" {...validacion}>
          <button
            type="button"
            onClick={() => setPaso("lista")}
            className="text-muted-foreground hover:text-foreground -my-2 inline-flex min-h-11 items-center gap-1 text-sm"
          >
            <ArrowLeft className="size-4" aria-hidden /> Volver al pedido
          </button>
          <div className="space-y-2">
            <Label htmlFor="pedido-nombre">Nombre</Label>
            <Input id="pedido-nombre" name="nombre" required maxLength={80} autoComplete="name" value={datos.nombre} onChange={campo("nombre")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="pedido-telefono">
              Teléfono <span className="text-muted-foreground font-normal">(opcional)</span>
            </Label>
            <Input
              id="pedido-telefono"
              name="telefono"
              type="tel"
              inputMode="tel"
              maxLength={30}
              autoComplete="tel"
              value={datos.telefono}
              onChange={campo("telefono")}
            />
          </div>
          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm leading-none font-medium">Entrega</legend>
            <div role="radiogroup" aria-label="Entrega" className="bg-muted grid grid-cols-2 gap-1 rounded-lg p-1">
              {(
                [
                  ["delivery", "Delivery"],
                  ["recojo", "Recojo en tienda"],
                ] as [Entrega, string][]
              ).map(([valor, etiqueta]) => (
                <button
                  key={valor}
                  type="button"
                  role="radio"
                  aria-checked={datos.entrega === valor}
                  onClick={() => setDatos((d) => ({ ...d, entrega: valor }))}
                  className={cn(
                    "min-h-11 rounded-md px-3 text-sm font-medium transition-colors md:min-h-9",
                    datos.entrega === valor ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {etiqueta}
                </button>
              ))}
            </div>
          </fieldset>
          {datos.entrega === "delivery" && (
            <div className="space-y-2">
              <Label htmlFor="pedido-direccion">Dirección de entrega</Label>
              <Input
                id="pedido-direccion"
                name="direccion"
                required
                maxLength={300}
                autoComplete="street-address"
                placeholder="Calle, número, referencia"
                data-mensaje="Escribe la dirección de entrega"
                value={datos.direccion}
                onChange={campo("direccion")}
              />
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="pedido-nota">
              Nota <span className="text-muted-foreground font-normal">(opcional)</span>
            </Label>
            <Textarea id="pedido-nota" name="nota" maxLength={500} rows={2} value={datos.nota} onChange={campo("nota")} />
          </div>
          <Total
            total={total}
            subtotal={subtotal}
            descuento={cuponVigente && { codigo: cuponVigente.codigo, monto: descuento }}
            moneda={moneda}
            onQuitarCupon={() => {
              quitarCupon();
              setError(null);
            }}
          />
          {error && (
            <p role="alert" className="text-destructive flex items-center gap-1.5 text-sm">
              <XCircle className="size-4 shrink-0" /> {error}
            </p>
          )}
          <Button type="submit" size="lg" disabled={enviando} aria-busy={enviando} className="w-full bg-green-700 text-white hover:bg-green-800">
            {enviando ? <Loader2 className="animate-spin" /> : <MessageCircle className="size-5" aria-hidden />}
            {enviando ? "Enviando…" : "Enviar pedido por WhatsApp"}
          </Button>
          {burbuja}
        </form>
      )}
    </HojaInferior>
  );
}

function Total({
  total,
  subtotal,
  descuento,
  moneda,
  onQuitarCupon,
}: {
  total: number;
  subtotal: number;
  descuento: { codigo: string; monto: number } | null;
  moneda: string;
  onQuitarCupon?: () => void;
}) {
  return (
    <div className="space-y-1 border-t pt-3">
      {descuento && (
        <>
          <div className="text-muted-foreground flex justify-between text-sm">
            <span>Subtotal</span>
            <span className="tabular-nums">{formatoMoneda(subtotal, moneda)}</span>
          </div>
          <div className="text-success flex justify-between text-sm">
            <span className="flex items-center gap-1">
              Cupón {descuento.codigo}
              {onQuitarCupon && (
                <button
                  type="button"
                  onClick={onQuitarCupon}
                  className="text-muted-foreground hover:text-foreground -my-3 inline-flex min-h-11 items-center px-1 text-xs underline md:min-h-0"
                >
                  Quitar
                </button>
              )}
            </span>
            <span className="tabular-nums">−{formatoMoneda(descuento.monto, moneda)}</span>
          </div>
        </>
      )}
      <div className="flex items-baseline justify-between">
        <span className="text-muted-foreground text-sm">Total</span>
        <span className="text-xl font-semibold tabular-nums">{formatoMoneda(total, moneda)}</span>
      </div>
    </div>
  );
}
