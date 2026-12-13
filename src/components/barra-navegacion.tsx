"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * Barra fina arriba de la pantalla mientras se navega entre páginas.
 * Arranca al hacer clic en un enlace interno y termina cuando cambia la URL.
 */
export function BarraNavegacion() {
  const pathname = usePathname();
  const params = useSearchParams();
  const [activa, setActiva] = useState(false);
  const [ancho, setAncho] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  // Fin: la URL cambió.
  useEffect(() => {
    if (timer.current) clearInterval(timer.current);
    const lleno = setTimeout(() => setAncho(100), 0);
    const t = setTimeout(() => {
      setActiva(false);
      setAncho(0);
    }, 200);
    return () => {
      clearTimeout(lleno);
      clearTimeout(t);
    };
  }, [pathname, params]);

  // Inicio: clic en un <a> interno que lleva a otra URL.
  useEffect(() => {
    function alClic(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.search === location.search) return;
      if (timer.current) clearInterval(timer.current);
      setActiva(true);
      setAncho(15);
      timer.current = setInterval(() => setAncho((w) => (w < 85 ? w + (90 - w) * 0.08 : w)), 150);
    }
    document.addEventListener("click", alClic, true);
    return () => {
      document.removeEventListener("click", alClic, true);
      if (timer.current) clearInterval(timer.current);
    };
  }, []);

  return (
    <div
      aria-hidden
      className="bg-primary pointer-events-none fixed top-0 left-0 z-50 h-0.5 transition-[width,opacity] duration-200"
      style={{ width: `${ancho}%`, opacity: activa ? 1 : 0 }}
    />
  );
}
