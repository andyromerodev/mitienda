"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, Loader2, Minus, Package, Plus, ScanBarcode, Search, ShoppingCart, Trash2, X } from "lucide-react";
import { cobrarVenta } from "@/app/panel/[slug]/caja/acciones";
import { resolveEffectivePrice, type PriceListRule, type VariantPriceOverride } from "@/features/pricing/domain/price-list";
import { etiquetaMetodoPago, paymentMethodsForCountry, type MetodoPago } from "@/lib/metodos-pago";
import { cn, formatoMoneda as dinero } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { HojaInferior } from "@/components/ui/hoja-inferior";
import { LectorCodigo, lectorDisponible } from "@/components/caja/lector-codigo";

export type ProductoCaja = {
  varianteId: string;
  productoId: string;
  producto: string;
  marca: string | null;
  variante: string;
  sku: string | null;
  codigoBarras: string | null;
  precio: number;
  precioVenta: number;
  stock: number;
  imagen: string | null;
};

type Linea = { varianteId: string; cantidad: number };
type Guardado = { clave: string; lineas: Linea[]; metodo: MetodoPago | null };
type Resultado = { numero: number; total: number; vuelto: number | null; metodo: MetodoPago };

const normalizar = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

const nombreLinea = (p: ProductoCaja) => (p.variante && p.variante !== "Única" ? `${p.producto} · ${p.variante}` : p.producto);

/** Céntimos para sumar sin errores de punto flotante. */
const cts = (n: number) => Math.round(n * 100);

function nuevaClave() {
  return crypto.randomUUID();
}

export function Caja({
  slug,
  tiendaId,
  catalogo,
  listasPrecios = [],
  preciosVariante = [],
  bloqueada,
  moneda,
  pais,
  puedeGestionarCatalogo = false,
}: {
  slug: string;
  tiendaId: string;
  catalogo: ProductoCaja[];
  listasPrecios?: PriceListRule[];
  preciosVariante?: VariantPriceOverride[];
  bloqueada: boolean;
  moneda: string;
  pais?: string | null;
  puedeGestionarCatalogo?: boolean;
}) {
  const formatoMoneda = (n: number) => dinero(n, moneda);
  const metodos = useMemo(() => paymentMethodsForCountry(pais), [pais]);
  const router = useRouter();
  const claveLocal = `mitienda-caja:${tiendaId}`;
  const porId = useMemo(() => new Map(catalogo.map((p) => [p.varianteId, p])), [catalogo]);
  const indice = useMemo(
    () =>
      catalogo.map((p) => ({
        p,
        texto: normalizar([p.producto, p.marca, p.variante !== "Única" ? p.variante : "", p.sku, p.codigoBarras].filter(Boolean).join(" ")),
      })),
    [catalogo],
  );

  const [q, setQ] = useState("");
  const [lineas, setLineas] = useState<Linea[]>([]);
  const [listaPrecioId, setListaPrecioId] = useState<string | null>(null);
  const [metodo, setMetodo] = useState<MetodoPago | null>(null);
  useEffect(() => {
    if (metodo && !metodos.some((m) => m.valor === metodo)) setMetodo(null);
  }, [metodo, metodos]);
  const [clave, setClave] = useState<string>("");
  const [recibido, setRecibido] = useState("");
  const [cliente, setCliente] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [carritoAbierto, setCarritoAbierto] = useState(false);
  const [escaneando, setEscaneando] = useState(false);
  const [hayLector, setHayLector] = useState(false);
  const [cobrando, iniciarCobro] = useTransition();
  const busquedaRef = useRef<HTMLInputElement>(null);
  const cargado = useRef(false);

  // Recupera el carrito si se recargó la página o se cayó la conexión a medio cobro.
  useEffect(() => {
    // Lectura única de APIs del navegador al montar (no existen en el servidor).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHayLector(lectorDisponible());
    try {
      const g = JSON.parse(localStorage.getItem(claveLocal) ?? "null") as Guardado | null;
      if (g?.clave) {
        setClave(g.clave);
        setLineas((g.lineas ?? []).filter((l) => porId.has(l.varianteId)));
        setMetodo(g.metodo ?? null);
      } else setClave(nuevaClave());
    } catch {
      setClave(nuevaClave());
    }
    cargado.current = true;
  }, [claveLocal, porId]);

  useEffect(() => {
    if (!cargado.current) return;
    try {
      localStorage.setItem(claveLocal, JSON.stringify({ clave, lineas, metodo } satisfies Guardado));
    } catch {}
  }, [claveLocal, clave, lineas, metodo]);

  const resultados = useMemo(() => {
    const t = normalizar(q.trim());
    if (!t) return catalogo.slice(0, 60);
    const palabras = t.split(/\s+/);
    return indice
      .filter(({ texto }) => palabras.every((w) => texto.includes(w)))
      .slice(0, 60)
      .map(({ p }) => p);
  }, [q, indice, catalogo]);

  const listaActiva = useMemo(() => listasPrecios.find((l) => l.id === listaPrecioId) ?? null, [listasPrecios, listaPrecioId]);
  const overridesPorVariante = useMemo(() => {
    if (!listaActiva) return new Map<string, VariantPriceOverride>();
    return new Map(preciosVariante.filter((o) => o.listaPrecioId === listaActiva.id).map((o) => [o.varianteId, o]));
  }, [preciosVariante, listaActiva]);

  const detalle = lineas
    .map((l) => {
      const p = porId.get(l.varianteId);
      if (!p) return null;
      const resolved = resolveEffectivePrice({
        basePrice: p.precio,
        salePrice: p.precioVenta,
        quantity: l.cantidad,
        priceList: listaActiva,
        override: overridesPorVariante.get(l.varianteId),
      });
      return { ...l, p, precioUnitario: resolved.unitPrice };
    })
    .filter((l): l is Linea & { p: ProductoCaja; precioUnitario: number } => l !== null);
  const totalCts = detalle.reduce((s, l) => s + cts(l.precioUnitario) * l.cantidad, 0);
  const total = totalCts / 100;
  const unidades = detalle.reduce((s, l) => s + l.cantidad, 0);
  const recibidoCts = recibido ? cts(Number(recibido.replace(",", "."))) : 0;
  const vueltoCts = metodo === "efectivo" && recibido ? recibidoCts - totalCts : null;

  function avisar(texto: string) {
    setAviso(texto);
    window.setTimeout(() => setAviso((a) => (a === texto ? null : a)), 2500);
  }

  function agregar(p: ProductoCaja, cuanto = 1) {
    setError(null);
    const actual = lineas.find((l) => l.varianteId === p.varianteId)?.cantidad ?? 0;
    if (actual + cuanto > p.stock) {
      avisar(p.stock <= 0 ? `${nombreLinea(p)} no tiene stock.` : `Solo hay ${p.stock} de ${nombreLinea(p)}.`);
      return false;
    }
    setLineas((ls) =>
      actual ? ls.map((l) => (l.varianteId === p.varianteId ? { ...l, cantidad: l.cantidad + cuanto } : l)) : [...ls, { varianteId: p.varianteId, cantidad: cuanto }],
    );
    if (navigator.vibrate) navigator.vibrate(30);
    return true;
  }

  function cambiarCantidad(varianteId: string, cantidad: number) {
    const p = porId.get(varianteId);
    if (!p) return;
    if (cantidad <= 0) return quitar(varianteId);
    if (cantidad > p.stock) {
      avisar(`Solo hay ${p.stock} de ${nombreLinea(p)}.`);
      cantidad = p.stock;
    }
    setLineas((ls) => ls.map((l) => (l.varianteId === varianteId ? { ...l, cantidad } : l)));
  }

  function quitar(varianteId: string) {
    setLineas((ls) => ls.filter((l) => l.varianteId !== varianteId));
  }

  /** Código exacto (lector USB/Bluetooth o cámara): busca por código de barras o SKU. */
  function porCodigo(codigo: string): ProductoCaja | undefined {
    const c = codigo.trim();
    if (!c) return;
    const cn = normalizar(c);
    return catalogo.find((p) => p.codigoBarras === c) ?? catalogo.find((p) => p.sku && normalizar(p.sku) === cn);
  }

  function alPresionarEnter() {
    const exacto = porCodigo(q);
    const elegido = exacto ?? (resultados.length === 1 ? resultados[0] : undefined);
    if (elegido) {
      if (agregar(elegido)) setQ("");
    } else if (q.trim()) {
      avisar(`No encontré "${q.trim()}".`);
    }
  }

  function vaciar() {
    setLineas([]);
    setRecibido("");
    setCliente("");
    setError(null);
  }

  function cobrar() {
    if (!metodo) {
      setError("Elige cómo pagó el cliente.");
      return;
    }
    if (metodo === "efectivo" && recibido && vueltoCts !== null && vueltoCts < 0) {
      setError("El monto recibido es menor que el total.");
      return;
    }
    setError(null);
    iniciarCobro(async () => {
      const r = await cobrarVenta(slug, {
        clave,
        metodoPago: metodo,
        clienteNombre: cliente.trim() || undefined,
        listaPrecioId,
        items: lineas.map(({ varianteId, cantidad }) => ({ varianteId, cantidad })),
      });
      if (!r.ok) {
        setError(r.error);
        return;
      }
      setResultado({ numero: r.numero, total: Number(r.total), vuelto: vueltoCts !== null ? vueltoCts / 100 : null, metodo });
      setCarritoAbierto(false);
      vaciar();
      setMetodo(null);
      setClave(nuevaClave());
      router.refresh(); // stock actualizado
    });
  }

  const carrito = (
    <PanelCarrito
      detalle={detalle}
      total={total}
      unidades={unidades}
      listasPrecios={listasPrecios}
      listaPrecioId={listaPrecioId}
      onCambiarLista={setListaPrecioId}
      metodos={metodos}
      metodo={metodo}
      setMetodo={(m) => {
        setMetodo(m);
        setError(null);
      }}
      recibido={recibido}
      setRecibido={setRecibido}
      vueltoCts={vueltoCts}
      cliente={cliente}
      setCliente={setCliente}
      error={error}
      cobrando={cobrando}
      bloqueada={bloqueada}
      onCambiar={cambiarCantidad}
      onVaciar={vaciar}
      onCobrar={cobrar}
      formatoMoneda={formatoMoneda}
    />
  );

  return (
    <div className="grid gap-4 pb-36 md:grid-cols-[minmax(0,1fr)_22rem] md:items-start md:pb-0">
      <section aria-label="Productos" className="min-w-0 space-y-3">
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            alPresionarEnter();
          }}
          className="flex gap-2"
        >
          <div className="relative flex-1">
            <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" aria-hidden />
            <Input
              ref={busquedaRef}
              type="search"
              inputMode="search"
              enterKeyHint="search"
              autoComplete="off"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar o escanear código…"
              aria-label="Buscar producto, SKU o código de barras"
              className="h-11 pl-9 text-base md:h-10 md:text-sm"
            />
          </div>
          {hayLector && (
            <Button type="button" variant="outline" size="icon" className="md:size-10" onClick={() => setEscaneando(true)} aria-label="Escanear con la cámara">
              <ScanBarcode className="size-5" aria-hidden />
            </Button>
          )}
        </form>

        <p aria-live="polite" className={cn("text-sm", aviso ? "text-amber-700 dark:text-amber-400" : "sr-only")}>
          {aviso}
        </p>

        {catalogo.length === 0 ? (
          <div className="rounded-lg border border-dashed p-8 text-center">
            <Package className="text-muted-foreground mx-auto mb-2 size-8" aria-hidden />
            <p className="font-medium">Aún no hay productos</p>
            {puedeGestionarCatalogo ? (
              <>
                <p className="text-muted-foreground mb-4 text-sm">Crea tus productos para empezar a vender desde la caja.</p>
                <Button asChild>
                  <Link href={`/panel/${slug}/productos/nuevo`}>Crear producto</Link>
                </Button>
              </>
            ) : (
              <p className="text-muted-foreground text-sm">Cuando la tienda tenga productos, aparecerán aquí para vender.</p>
            )}
          </div>
        ) : resultados.length === 0 ? (
          <p className="text-muted-foreground rounded-lg border border-dashed p-6 text-center text-sm">No hay productos que coincidan con «{q}».</p>
        ) : (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-2">
            {resultados.map((p) => {
              const enCarrito = lineas.find((l) => l.varianteId === p.varianteId)?.cantidad ?? 0;
              const agotado = p.stock <= 0;
              const oferta = p.precioVenta < p.precio;
              return (
                <li key={p.varianteId}>
                  <button
                    type="button"
                    onClick={() => agregar(p)}
                    disabled={agotado}
                    className={cn(
                      "bg-card hover:bg-muted/60 active:bg-muted focus-visible:ring-ring/50 relative flex min-h-16 w-full items-center gap-3 rounded-lg border p-2 text-left outline-none transition-colors focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-55",
                      enCarrito > 0 && "border-primary/60 bg-secondary/60",
                    )}
                  >
                    <span className="bg-muted flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-md">
                      {p.imagen ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.imagen} alt="" className="size-full object-cover" loading="lazy" />
                      ) : (
                        <Package className="text-muted-foreground size-5" aria-hidden />
                      )}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="line-clamp-2 text-sm leading-tight font-medium">
                        {p.producto}
                        {p.variante !== "Única" && <span className="text-muted-foreground font-normal"> · {p.variante}</span>}
                      </span>
                      <span className="flex items-baseline justify-between gap-2">
                        <span className={cn("text-xs", agotado ? "text-destructive" : p.stock <= 3 ? "text-amber-700 dark:text-amber-400" : "text-muted-foreground")}>
                          {agotado ? "Sin stock" : `Stock: ${p.stock}`}
                        </span>
                        <span className="shrink-0 text-right">
                          {oferta && <span className="text-muted-foreground mr-1.5 text-xs tabular-nums line-through">{formatoMoneda(p.precio)}</span>}
                          <span className="text-sm font-semibold tabular-nums">{formatoMoneda(p.precioVenta)}</span>
                        </span>
                      </span>
                    </span>
                    {enCarrito > 0 && (
                      <span className="bg-primary text-primary-foreground absolute -top-1.5 -right-1.5 flex size-6 items-center justify-center rounded-full text-xs font-semibold tabular-nums">
                        {enCarrito}
                        <span className="sr-only"> en el carrito</span>
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Escritorio: carrito fijo a la derecha */}
      <aside aria-label="Carrito" className="bg-card sticky top-4 hidden rounded-xl border md:block">
        {carrito}
      </aside>

      {/* Móvil: barra con el total encima de la navegación inferior; abre el carrito.
          El botón flotante de soporte sube por encima de esta barra para no taparla. */}
      <style>{`@media (width < 48rem) { :root:has([data-barra-caja]) { --fab-inferior: calc(var(--barra-inferior) + 5.25rem); } }`}</style>
      <div data-barra-caja className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 px-3 pb-2 md:hidden">
        <button
          type="button"
          onClick={() => setCarritoAbierto(true)}
          aria-haspopup="dialog"
          aria-expanded={carritoAbierto}
          className="bg-primary text-primary-foreground focus-visible:ring-ring/50 mx-auto flex h-14 w-full max-w-lg items-center justify-between gap-3 rounded-xl px-4 shadow-lg outline-none focus-visible:ring-[3px]"
        >
          <span className="flex items-center gap-2 text-sm font-medium">
            <ShoppingCart className="size-5" aria-hidden />
            {unidades === 0 ? "Carrito vacío" : `${unidades} ${unidades === 1 ? "producto" : "productos"}`}
          </span>
          <span className="text-base font-semibold tabular-nums">{formatoMoneda(total)}</span>
        </button>
      </div>
      <HojaInferior abierta={carritoAbierto} onAbiertaChange={setCarritoAbierto} titulo="Carrito" className="md:hidden">
        {carrito}
      </HojaInferior>

      {hayLector && (
        <HojaInferior abierta={escaneando} onAbiertaChange={setEscaneando} titulo="Escanear código">
          {escaneando && (
            <LectorCodigo
              onCodigo={(codigo) => {
                const p = porCodigo(codigo);
                if (!p) {
                  avisar(`El código ${codigo} no está en tus productos.`);
                  return false;
                }
                const ok = agregar(p);
                if (ok) avisar(`Agregado: ${nombreLinea(p)}`);
                return ok;
              }}
              aviso={aviso}
            />
          )}
        </HojaInferior>
      )}

      <HojaInferior abierta={resultado !== null} onAbiertaChange={(v) => !v && setResultado(null)} titulo="Venta registrada">
        {resultado && (
          <div className="space-y-4 pb-2 text-center">
            <CheckCircle2 className="text-success mx-auto size-12" aria-hidden />
            <div>
              <p className="text-muted-foreground text-sm">Venta #{resultado.numero}</p>
              <p className="text-3xl font-semibold tabular-nums">{formatoMoneda(resultado.total)}</p>
              <p className="text-muted-foreground text-sm">{etiquetaMetodoPago(resultado.metodo)}</p>
            </div>
            {resultado.vuelto !== null && resultado.vuelto > 0 && (
              <p className="bg-secondary rounded-lg p-3 text-lg">
                Vuelto: <strong className="tabular-nums">{formatoMoneda(resultado.vuelto)}</strong>
              </p>
            )}
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button variant="outline" className="flex-1" asChild>
                <Link href={`/panel/${slug}/caja/ventas`}>Ver ventas de hoy</Link>
              </Button>
              <Button
                className="flex-1"
                onClick={() => {
                  setResultado(null);
                  busquedaRef.current?.focus();
                }}
              >
                Nueva venta
              </Button>
            </div>
          </div>
        )}
      </HojaInferior>
    </div>
  );
}

function PanelCarrito({
  detalle,
  total,
  unidades,
  listasPrecios,
  listaPrecioId,
  onCambiarLista,
  metodos,
  metodo,
  setMetodo,
  recibido,
  setRecibido,
  vueltoCts,
  cliente,
  setCliente,
  error,
  cobrando,
  bloqueada,
  onCambiar,
  onVaciar,
  onCobrar,
  formatoMoneda,
}: {
  detalle: (Linea & { p: ProductoCaja; precioUnitario: number })[];
  total: number;
  unidades: number;
  listasPrecios: PriceListRule[];
  listaPrecioId: string | null;
  onCambiarLista: (id: string | null) => void;
  metodos: { valor: MetodoPago; etiqueta: string }[];
  metodo: MetodoPago | null;
  setMetodo: (m: MetodoPago) => void;
  recibido: string;
  setRecibido: (v: string) => void;
  vueltoCts: number | null;
  cliente: string;
  setCliente: (v: string) => void;
  error: string | null;
  cobrando: boolean;
  bloqueada: boolean;
  onCambiar: (id: string, n: number) => void;
  onVaciar: () => void;
  onCobrar: () => void;
  formatoMoneda: (n: number) => string;
}) {
  const vacio = detalle.length === 0;
  return (
    <div className="flex flex-col gap-4 md:p-4">
      <div className="hidden items-center justify-between md:flex">
        <h2 className="font-semibold">Carrito {unidades > 0 && <span className="text-muted-foreground font-normal">({unidades})</span>}</h2>
        {!vacio && (
          <button type="button" onClick={onVaciar} className="text-muted-foreground hover:text-foreground text-xs underline-offset-2 hover:underline">
            Vaciar
          </button>
        )}
      </div>

      {listasPrecios.length > 0 && (
        <div className="space-y-1">
          <label htmlFor="tarifa-caja" className="text-muted-foreground block text-xs font-medium">
            Tarifa
          </label>
          <select
            id="tarifa-caja"
            value={listaPrecioId ?? ""}
            onChange={(e) => onCambiarLista(e.target.value || null)}
            className="border-input bg-background h-9 w-full rounded-md border px-2.5 text-sm"
          >
            <option value="">Precio estándar</option>
            {listasPrecios.map((l) => (
              <option key={l.id} value={l.id}>
                {l.nombre}
                {l.descuentoPorcentaje ? ` (-${l.descuentoPorcentaje}%)` : ""}
              </option>
            ))}
          </select>
        </div>
      )}

      {vacio ? (
        <p className="text-muted-foreground py-6 text-center text-sm">Toca un producto o escanea su código para agregarlo.</p>
      ) : (
        <ul className="divide-y md:max-h-[40vh] md:overflow-y-auto">
          {detalle.map(({ varianteId, cantidad, p, precioUnitario }) => (
            <li key={varianteId} className="flex items-center gap-2 py-2">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{nombreLinea(p)}</p>
                <p className="text-muted-foreground text-xs tabular-nums">
                  {formatoMoneda(precioUnitario)} c/u · <span className="text-foreground font-medium">{formatoMoneda((cts(precioUnitario) * cantidad) / 100)}</span>
                </p>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="md:size-8"
                  onClick={() => onCambiar(varianteId, cantidad - 1)}
                  aria-label={cantidad === 1 ? `Quitar ${nombreLinea(p)}` : `Uno menos de ${nombreLinea(p)}`}
                >
                  {cantidad === 1 ? <Trash2 aria-hidden /> : <Minus aria-hidden />}
                </Button>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={p.stock}
                  value={cantidad}
                  onChange={(e) => {
                    const n = Number.parseInt(e.target.value, 10);
                    if (!Number.isNaN(n)) onCambiar(varianteId, n);
                  }}
                  aria-label={`Cantidad de ${nombreLinea(p)}`}
                  className="border-input focus-visible:ring-ring/50 h-11 w-12 rounded-md border bg-transparent text-center text-sm tabular-nums outline-none focus-visible:ring-[3px] md:h-8 [&::-webkit-inner-spin-button]:appearance-none"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="md:size-8"
                  onClick={() => onCambiar(varianteId, cantidad + 1)}
                  disabled={cantidad >= p.stock}
                  aria-label={`Uno más de ${nombreLinea(p)}`}
                >
                  <Plus aria-hidden />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {!vacio && (
        <button type="button" onClick={onVaciar} className="text-muted-foreground -mt-2 self-start text-xs underline-offset-2 hover:underline md:hidden">
          <X className="mr-1 inline size-3" aria-hidden />
          Vaciar carrito
        </button>
      )}

      <div className="flex items-baseline justify-between border-t pt-3">
        <span className="text-muted-foreground text-sm">Total</span>
        <span className="text-2xl font-semibold tabular-nums">{formatoMoneda(total)}</span>
      </div>

      <fieldset disabled={vacio} className="space-y-2 disabled:opacity-60">
        <legend className="mb-2 text-sm font-medium">Método de pago</legend>
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Método de pago">
          {metodos.map((m) => (
            <button
              key={m.valor}
              type="button"
              role="radio"
              aria-checked={metodo === m.valor}
              onClick={() => setMetodo(m.valor)}
              className={cn(
                "focus-visible:ring-ring/50 h-11 rounded-md border text-sm font-medium outline-none transition-colors focus-visible:ring-[3px] md:h-9",
                metodo === m.valor ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted",
              )}
            >
              {m.etiqueta}
            </button>
          ))}
        </div>
      </fieldset>

      {metodo === "efectivo" && !vacio && (
        <div className="grid grid-cols-2 items-end gap-2">
          <label className="space-y-1 text-sm">
            <span className="font-medium">Recibido</span>
            <Input
              inputMode="decimal"
              placeholder="0.00"
              value={recibido}
              onChange={(e) => setRecibido(e.target.value.replace(/[^\d.,]/g, ""))}
              className="h-11 text-base tabular-nums md:h-9 md:text-sm"
            />
          </label>
          <p className="pb-2 text-sm" aria-live="polite">
            {vueltoCts === null ? (
              <span className="text-muted-foreground">Vuelto: —</span>
            ) : vueltoCts < 0 ? (
              <span className="text-destructive">Faltan {formatoMoneda(-vueltoCts / 100)}</span>
            ) : (
              <>
                Vuelto: <strong className="tabular-nums">{formatoMoneda(vueltoCts / 100)}</strong>
              </>
            )}
          </p>
        </div>
      )}

      {!vacio && (
        <details className="text-sm">
          <summary className="text-muted-foreground cursor-pointer select-none">Nombre del cliente (opcional)</summary>
          <Input value={cliente} onChange={(e) => setCliente(e.target.value)} maxLength={80} placeholder="Ej. Sra. Rosa" className="mt-2 h-11 text-base md:h-9 md:text-sm" />
        </details>
      )}

      {error && (
        <p role="alert" className="bg-destructive/10 text-destructive rounded-md p-2 text-sm">
          {error}
        </p>
      )}
      {bloqueada && <p className="text-muted-foreground text-sm">Tu plan venció: renuévalo para seguir cobrando.</p>}

      <Button size="lg" className="h-12 w-full text-base" disabled={vacio || cobrando || bloqueada} onClick={onCobrar}>
        {cobrando ? <Loader2 className="size-5 animate-spin" aria-hidden /> : null}
        {cobrando ? "Registrando…" : `Cobrar ${formatoMoneda(total)}`}
      </Button>
    </div>
  );
}
