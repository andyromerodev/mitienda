"use client";

import { useEffect, useRef } from "react";

/** Clave pública de prueba de Cloudflare: siempre aprueba. Solo para desarrollo. */
const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "1x00000000000000000000AA";
const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

type Turnstile = {
  render(el: HTMLElement, opciones: Record<string, unknown>): string;
  reset(id: string): void;
  remove(id: string): void;
};
declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

let cargando: Promise<Turnstile> | null = null;
function cargarScript(): Promise<Turnstile> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  cargando ??= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SCRIPT;
    s.async = true;
    s.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("Turnstile no cargó")));
    s.onerror = () => {
      cargando = null;
      reject(new Error("Turnstile no cargó"));
    };
    document.head.appendChild(s);
  });
  return cargando;
}

/**
 * Widget de Cloudflare Turnstile. Agrega al formulario un campo oculto
 * `cf-turnstile-response` y se renueva solo después de cada envío,
 * porque cada token sirve una sola vez.
 */
export function TurnstileWidget() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let id: string | undefined;
    let api: Turnstile | undefined;
    let cancelado = false;
    const form = ref.current?.closest("form");
    const renovar = () => setTimeout(() => id && api?.reset(id), 0);

    cargarScript()
      .then((t) => {
        if (cancelado || !ref.current) return;
        api = t;
        id = t.render(ref.current, {
          sitekey: SITE_KEY,
          language: "es",
          "refresh-expired": "auto",
        });
        form?.addEventListener("submit", renovar);
      })
      .catch(() => {
        // Sin widget no hay token y el servidor rechaza el envío: falla cerrado.
      });

    return () => {
      cancelado = true;
      form?.removeEventListener("submit", renovar);
      if (id) api?.remove(id);
    };
  }, []);

  return <div ref={ref} className="min-h-[65px]" />;
}
