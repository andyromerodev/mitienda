"use client";

import { createContext, useCallback, useContext, useMemo, useState, useSyncExternalStore } from "react";
import { MAX_CANTIDAD_LINEA, MAX_LINEAS_PEDIDO, type LineaCarrito, totalLineas } from "@/lib/pedido";

/* ------------------------------------------------------------------------ */
/*  Almacén en localStorage (una clave por tienda). Si localStorage falla     */
/*  (modo privado, cuota llena), el carrito vive en memoria hasta recargar.   */
/* ------------------------------------------------------------------------ */

const VACIO: LineaCarrito[] = [];
const oyentes = new Set<() => void>();
const lecturas = new Map<string, { raw: string | null; lineas: LineaCarrito[] }>();
const memoria = new Map<string, LineaCarrito[]>();

function parsear(raw: string | null): LineaCarrito[] {
  if (!raw) return VACIO;
  try {
    const datos: unknown = JSON.parse(raw);
    if (!Array.isArray(datos)) return VACIO;
    return datos
      .filter(
        (l): l is LineaCarrito =>
          l && typeof l.varianteId === "string" && typeof l.producto === "string" && typeof l.precio === "string" && Number.isInteger(l.cantidad) && l.cantidad > 0,
      )
      .slice(0, MAX_LINEAS_PEDIDO);
  } catch {
    return VACIO;
  }
}

function leer(clave: string): LineaCarrito[] {
  if (memoria.has(clave)) return memoria.get(clave)!;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(clave);
  } catch {}
  const previa = lecturas.get(clave);
  if (previa && previa.raw === raw) return previa.lineas;
  const lineas = parsear(raw);
  lecturas.set(clave, { raw, lineas });
  return lineas;
}

function escribir(clave: string, lineas: LineaCarrito[]) {
  try {
    if (lineas.length) localStorage.setItem(clave, JSON.stringify(lineas));
    else localStorage.removeItem(clave);
    memoria.delete(clave);
  } catch {
    memoria.set(clave, lineas);
  }
  oyentes.forEach((f) => f());
}

function suscribir(f: () => void) {
  oyentes.add(f);
  // Otra pestaña de la misma tienda cambió el carrito.
  window.addEventListener("storage", f);
  return () => {
    oyentes.delete(f);
    window.removeEventListener("storage", f);
  };
}

/* ------------------------------------------------------------------------ */

type Carrito = {
  slug: string;
  moneda: string;
  lineas: LineaCarrito[];
  unidades: number;
  total: number;
  agregar: (linea: LineaCarrito) => void;
  cambiarCantidad: (varianteId: string, cantidad: number) => void;
  quitar: (varianteId: string) => void;
  vaciar: () => void;
  abierto: boolean;
  setAbierto: (v: boolean) => void;
};

const Contexto = createContext<Carrito | null>(null);

/** Tope de una línea: stock conocido y el máximo permitido. */
export function topeLinea(l: { stock: number | null }) {
  return Math.min(MAX_CANTIDAD_LINEA, l.stock ?? MAX_CANTIDAD_LINEA);
}

export function ProveedorCarrito({ slug, moneda, children }: { slug: string; moneda: string; children: React.ReactNode }) {
  const clave = `mitienda-carrito-${slug}`;
  const lineas = useSyncExternalStore(
    suscribir,
    () => leer(clave),
    () => VACIO,
  );
  const [abierto, setAbierto] = useState(false);

  const agregar = useCallback(
    (nueva: LineaCarrito) => {
      const actuales = leer(clave);
      const existente = actuales.find((l) => l.varianteId === nueva.varianteId);
      if (existente) {
        const tope = topeLinea(nueva);
        escribir(
          clave,
          actuales.map((l) => (l === existente ? { ...nueva, cantidad: Math.min(tope, existente.cantidad + nueva.cantidad) } : l)),
        );
      } else if (actuales.length < MAX_LINEAS_PEDIDO) {
        escribir(clave, [...actuales, { ...nueva, cantidad: Math.min(topeLinea(nueva), nueva.cantidad) }]);
      }
    },
    [clave],
  );

  const cambiarCantidad = useCallback(
    (varianteId: string, cantidad: number) => {
      escribir(
        clave,
        leer(clave).map((l) => (l.varianteId === varianteId ? { ...l, cantidad: Math.max(1, Math.min(topeLinea(l), cantidad)) } : l)),
      );
    },
    [clave],
  );

  const quitar = useCallback((varianteId: string) => escribir(clave, leer(clave).filter((l) => l.varianteId !== varianteId)), [clave]);
  const vaciar = useCallback(() => escribir(clave, []), [clave]);

  const valor = useMemo<Carrito>(
    () => ({
      slug,
      moneda,
      lineas,
      unidades: lineas.reduce((n, l) => n + l.cantidad, 0),
      total: totalLineas(lineas),
      agregar,
      cambiarCantidad,
      quitar,
      vaciar,
      abierto,
      setAbierto,
    }),
    [slug, moneda, lineas, agregar, cambiarCantidad, quitar, vaciar, abierto],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

/** Carrito de la tienda actual, o null si la tienda no acepta pedidos (sin WhatsApp o no disponible). */
export function useCarrito() {
  return useContext(Contexto);
}
