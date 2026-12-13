"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import {
  BatteryFull,
  Link2,
  MessageCircle,
  PackageMinus,
  ReceiptText,
  Search,
  Signal,
  Store,
  Wifi,
} from "lucide-react";
import { Flotar, SUAVE } from "./movimiento";

const PRODUCTOS = [
  { nombre: "Arroz 1 kg", precio: "S/ 4.80", imagen: "https://images.unsplash.com/photo-1612293683104-1e02ab34ab43?auto=format&fit=crop&w=300&q=80" },
  { nombre: "Aceite 1 L", precio: "S/ 9.90", imagen: "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=300&q=80" },
  { nombre: "Gaseosa 500 ml", precio: "S/ 2.50", imagen: "https://images.unsplash.com/photo-1695191531200-2d64a72ab782?auto=format&fit=crop&w=300&q=80" },
  { nombre: "Leche 400 g", precio: "S/ 4.20", imagen: "https://images.unsplash.com/photo-1563636619-e9143da7973b?auto=format&fit=crop&w=300&q=80" },
  { nombre: "Pan de molde", precio: "S/ 7.50", imagen: "https://images.unsplash.com/photo-1533782654613-826a072dd6f3?auto=format&fit=crop&w=300&q=80" },
  { nombre: "Detergente", precio: "S/ 6.30", imagen: "https://images.unsplash.com/photo-1624372635310-01d078c05dd9?auto=format&fit=crop&w=300&q=80" },
];

const CATEGORIAS = ["Todo", "Abarrotes", "Bebidas", "Limpieza"];

const AVISOS = [
  { icono: MessageCircle, color: "bg-green-600", app: "WhatsApp", titulo: "Nuevo pedido", texto: "2 × Gaseosa 500 ml · 1 × Pan de molde" },
  { icono: ReceiptText, color: "bg-zinc-900 dark:bg-zinc-700", app: "MiTienda", titulo: "Venta registrada", texto: "+ S/ 17.30 · el stock se descontó solo" },
  { icono: PackageMinus, color: "bg-amber-500", app: "MiTienda", titulo: "Por reponer", texto: "Aceite 1 L · quedan 3 unidades" },
];

/** Botón lateral del teléfono. */
function Boton({ lado, top, alto }: { lado: "izq" | "der"; top: number; alto: number }) {
  return (
    <span
      aria-hidden
      style={{ top, height: alto }}
      className={
        "absolute w-[3px] bg-gradient-to-b from-zinc-400 to-zinc-500 dark:from-zinc-500 dark:to-zinc-700 " +
        (lado === "izq" ? "-left-[3px] rounded-l-sm" : "-right-[3px] rounded-r-sm")
      }
    />
  );
}

/**
 * Teléfono de gama alta dibujado en CSS (marco de titanio, bordes finos,
 * isla dinámica) con una vitrina de muestra. Los avisos bajan desde la isla
 * como notificaciones del sistema.
 */
export function MaquetaCelular() {
  const reducir = useReducedMotion();
  const [aviso, setAviso] = useState(0);

  useEffect(() => {
    if (reducir) return;
    const t = setInterval(() => setAviso((a) => (a + 1) % AVISOS.length), 3400);
    return () => clearInterval(t);
  }, [reducir]);

  const actual = AVISOS[aviso];

  return (
    <div className="relative mx-auto w-[272px] sm:w-[296px]" aria-hidden>
      {/* Brillo de fondo */}
      <div className="absolute -inset-16 -z-10 rounded-full bg-gradient-to-tr from-emerald-300/50 via-amber-200/40 to-transparent blur-3xl dark:from-emerald-500/25 dark:via-amber-500/10" />

      <m.div
        initial={{ opacity: 0, y: 48, rotate: -3 }}
        animate={{ opacity: 1, y: 0, rotate: 0 }}
        transition={{ duration: 1, ease: SUAVE, delay: 0.25 }}
      >
        <Flotar distancia={6}>
          <div className="relative">
            {/* Botones: acción y volumen a la izquierda; encendido y cámara a la derecha */}
            <Boton lado="izq" top={112} alto={26} />
            <Boton lado="izq" top={156} alto={46} />
            <Boton lado="izq" top={212} alto={46} />
            <Boton lado="der" top={170} alto={72} />
            <Boton lado="der" top={318} alto={40} />

            {/* Marco de titanio */}
            <div className="rounded-[3.25rem] bg-gradient-to-br from-zinc-200 via-zinc-400 to-zinc-300 p-[3px] shadow-[0_40px_80px_-20px_rgba(6,78,59,0.35)] dark:from-zinc-500 dark:via-zinc-700 dark:to-zinc-600 dark:shadow-[0_40px_80px_-20px_rgba(0,0,0,0.8)]">
              {/* Borde negro fino */}
              <div className="rounded-[3.1rem] bg-black p-[7px]">
                {/* Pantalla */}
                <div className="bg-background relative aspect-[9/19.5] overflow-hidden rounded-[2.65rem]">
                  {/* Barra de estado */}
                  <div className="absolute inset-x-0 top-0 z-20 flex h-11 items-center justify-between px-7 text-[13px] font-semibold text-white">
                    <span>9:41</span>
                    <span className="flex items-center gap-1">
                      <Signal className="size-3.5" strokeWidth={2.5} />
                      <Wifi className="size-3.5" strokeWidth={2.5} />
                      <BatteryFull className="size-4" strokeWidth={2} />
                    </span>
                  </div>
                  {/* Isla dinámica */}
                  <div className="absolute top-2.5 left-1/2 z-30 flex h-[25px] w-[84px] -translate-x-1/2 items-center justify-end rounded-full bg-black pr-2.5">
                    <span className="size-2 rounded-full bg-zinc-800 ring-1 ring-zinc-700/60" />
                  </div>

                  {/* Notificación que baja desde la isla */}
                  <div className="absolute inset-x-2 top-11 z-20">
                    <AnimatePresence mode="wait" initial={false}>
                      <m.div
                        key={aviso}
                        initial={{ opacity: 0, y: -24, scale: 0.9 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -16, scale: 0.95 }}
                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                        className="flex items-start gap-2.5 rounded-[1.1rem] border border-white/40 bg-white/80 p-2.5 shadow-lg backdrop-blur-xl dark:border-white/10 dark:bg-zinc-800/80"
                      >
                        <span className={`${actual.color} flex size-8 shrink-0 items-center justify-center rounded-[0.6rem] text-white`}>
                          <actual.icono className="size-4" />
                        </span>
                        <div className="min-w-0 flex-1 leading-tight">
                          <p className="flex justify-between text-[10px] text-zinc-500 dark:text-zinc-400">
                            <span>{actual.app}</span>
                            <span>ahora</span>
                          </p>
                          <p className="text-[12px] font-semibold text-zinc-900 dark:text-white">{actual.titulo}</p>
                          <p className="truncate text-[11px] text-zinc-600 dark:text-zinc-300">{actual.texto}</p>
                        </div>
                      </m.div>
                    </AnimatePresence>
                  </div>

                  {/* Cabecera de la tienda */}
                  <div className="bg-gradient-to-br from-emerald-600 to-emerald-700 px-4 pt-[7.25rem] pb-3.5 text-white">
                    <div className="flex items-center gap-2.5">
                      <span className="flex size-9 items-center justify-center rounded-full bg-white/20">
                        <Store className="size-4" />
                      </span>
                      <div className="leading-tight">
                        <p className="text-[15px] font-semibold">Bodega Doña Rosa</p>
                        <p className="text-[11px] text-white/80">Abierto · Delivery en el barrio</p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2.5 px-3 pt-3">
                    <div className="text-muted-foreground flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11px]">
                      <Search className="size-3.5" /> Buscar productos
                    </div>
                    <div className="flex gap-1.5">
                      {CATEGORIAS.map((c, i) => (
                        <span
                          key={c}
                          className={
                            "rounded-full px-2.5 py-1 text-[10px] font-medium " +
                            (i === 0 ? "bg-foreground text-background" : "bg-muted text-muted-foreground")
                          }
                        >
                          {c}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Catálogo */}
                  <m.div
                    className="grid grid-cols-2 gap-2 p-3"
                    initial="oculto"
                    animate="visible"
                    variants={{ oculto: {}, visible: { transition: { staggerChildren: 0.07, delayChildren: 0.8 } } }}
                  >
                    {PRODUCTOS.map((p) => (
                      <m.div
                        key={p.nombre}
                        variants={{ oculto: { opacity: 0, y: 10, scale: 0.94 }, visible: { opacity: 1, y: 0, scale: 1 } }}
                        className="bg-card rounded-xl border p-1.5"
                      >
                        <div className="bg-muted mb-1 h-11 overflow-hidden rounded-lg">
                          <img
                            src={p.imagen}
                            alt={p.nombre}
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <p className="truncate px-0.5 text-[10.5px] font-medium">{p.nombre}</p>
                        <div className="flex items-center justify-between px-0.5">
                          <span className="text-[10.5px] font-semibold">{p.precio}</span>
                          <span className="flex size-[18px] items-center justify-center rounded-full bg-emerald-600 text-[11px] leading-none text-white">
                            +
                          </span>
                        </div>
                      </m.div>
                    ))}
                  </m.div>

                  {/* Botón de pedido + indicador de inicio */}
                  <div className="from-background via-background/95 absolute inset-x-0 bottom-0 bg-gradient-to-t to-transparent px-3 pt-8 pb-6">
                    <div className="flex items-center justify-center gap-2 rounded-full bg-green-600 py-2 text-[11px] font-medium text-white shadow-md">
                      <MessageCircle className="size-3.5" /> Pedir por WhatsApp
                    </div>
                  </div>
                  <span className="bg-foreground/80 absolute bottom-1.5 left-1/2 h-1 w-24 -translate-x-1/2 rounded-full" />
                </div>
              </div>
            </div>
          </div>
        </Flotar>
      </m.div>

      {/* Tarjetas flotantes alrededor (pantallas medianas en adelante) */}
      <Flotar className="absolute top-[24%] -left-28 hidden sm:block lg:-left-20 xl:-left-44" retraso={0.6} distancia={9}>
        <m.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, ease: SUAVE, delay: 1.2 }}
          className="bg-background/90 flex items-center gap-2.5 rounded-2xl border px-3.5 py-3 shadow-xl backdrop-blur"
        >
          <span className="flex size-8 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
            <Link2 className="size-4" />
          </span>
          <div className="leading-tight">
            <p className="text-sm font-semibold">Tu enlace está listo</p>
            <p className="text-muted-foreground text-xs">Compártelo por WhatsApp</p>
          </div>
        </m.div>
      </Flotar>

      <Flotar className="absolute bottom-[18%] -right-24 hidden sm:block lg:-right-8 xl:-right-24" retraso={1.2} distancia={10}>
        <m.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, ease: SUAVE, delay: 1.4 }}
          className="bg-background/90 rounded-2xl border px-4 py-3 shadow-xl backdrop-blur"
        >
          <p className="text-muted-foreground text-xs">Ventas de hoy</p>
          <p className="text-xl font-bold">S/ 486.50</p>
          <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">▲ 23 ventas</p>
        </m.div>
      </Flotar>
    </div>
  );
}
