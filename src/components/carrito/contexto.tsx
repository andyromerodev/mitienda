"use client";

import { createContext, useCallback, useContext, useMemo, useState, useSyncExternalStore } from "react";
import { agregarLinea, cambiarCantidad as cambiarCantidadLinea, parsearLineas, quitarLinea, topeLinea } from "@/features/carrito/domain/carrito";
import { type LineaCarrito, totalLineas } from "@/features/carrito/domain/pedido";

/* ------------------------------------------------------------------------ */
/*  Almacén en localStorage (una clave por tienda). Si localStorage falla     */
/*  (modo privado, cuota llena), el carrito vive en memoria hasta recargar.   */
/* ------------------------------------------------------------------------ */

const VACIO: LineaCarrito[] = [];
const oyentes = new Set<() => void>();
const lecturas = new Map<string, { raw: string | null; lineas: LineaCarrito[] }>();
const memoria = new Map<string, LineaCarrito[]>();

function leer(clave: string): LineaCarrito[] {
  if (memoria.has(clave)) return memoria.get(clave)!;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(clave);
  } catch {}
  const previa = lecturas.get(clave);
  if (previa && previa.raw === raw) return previa.lineas;
  const lineas = parsearLineas(raw);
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

export { topeLinea };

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
      const siguientes = agregarLinea(actuales, nueva);
      if (siguientes !== actuales) escribir(clave, siguientes);
    },
    [clave],
  );

  const cambiarCantidad = useCallback(
    (varianteId: string, cantidad: number) => escribir(clave, cambiarCantidadLinea(leer(clave), varianteId, cantidad)),
    [clave],
  );

  const quitar = useCallback((varianteId: string) => escribir(clave, quitarLinea(leer(clave), varianteId)), [clave]);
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
