"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Cuenta visitas y clics a WhatsApp de la vitrina para el dueño (ver src/lib/analitica.ts).
 * Sin cookies ni identificadores: solo se guarda en este navegador el último día
 * contado, para saber si es un visitante nuevo de hoy. No dibuja nada.
 */
export function AnaliticaVitrina({ tiendaId, timeZone }: { tiendaId: string; timeZone: string }) {
  const pathname = usePathname();
  const producto = pathname.match(/\/p\/([^/?#]+)\/?$/)?.[1] ?? null;

  // Una vista por página abierta (también al navegar dentro de la vitrina).
  useEffect(() => {
    if (esAutomatizado()) return;
    const clave = `mitienda-visita:${tiendaId}`;
    const hoy = new Date().toLocaleDateString("en-CA", { timeZone });
    let nuevo = false;
    try {
      nuevo = localStorage.getItem(clave) !== hoy;
      if (nuevo) localStorage.setItem(clave, hoy);
    } catch {
      // Navegación privada o almacenamiento bloqueado: se cuenta la vista, no el visitante.
    }
    enviar({ t: tiendaId, e: "vista", p: producto, n: nuevo });
  }, [tiendaId, pathname, producto, timeZone]);

  // Clics a cualquier enlace de WhatsApp de la tienda (cabecera, barra inferior, "consultar" del producto).
  useEffect(() => {
    function alClic(ev: MouseEvent) {
      const a = (ev.target as Element | null)?.closest?.("a[href]");
      if (!(a instanceof HTMLAnchorElement) || !/^https:\/\/wa\.me\/\d/.test(a.href) || esAutomatizado()) return;
      enviar({ t: tiendaId, e: "whatsapp", p: producto });
    }
    document.addEventListener("click", alClic, true);
    return () => document.removeEventListener("click", alClic, true);
  }, [tiendaId, producto]);

  return null;
}

function esAutomatizado() {
  return typeof navigator === "undefined" || navigator.webdriver === true;
}

function enviar(datos: { t: string; e: "vista" | "whatsapp"; p: string | null; n?: boolean }) {
  const cuerpo = JSON.stringify(datos);
  try {
    // sendBeacon sobrevive a que la página se cierre o se vaya a WhatsApp; text/plain evita el preflight.
    if (navigator.sendBeacon?.("/api/vitrina/evento", new Blob([cuerpo], { type: "text/plain" }))) return;
  } catch {
    // sigue con fetch
  }
  fetch("/api/vitrina/evento", { method: "POST", body: cuerpo, keepalive: true }).catch(() => {});
}
