"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";

/*
 * Lector de códigos con la cámara usando la API nativa BarcodeDetector
 * (Chrome en Android y escritorio). Sin librerías: no suma peso al Worker.
 * En navegadores sin la API el botón de cámara no se muestra; un lector
 * USB/Bluetooth sigue funcionando porque escribe en el buscador y pulsa Enter.
 */

type Detector = { detect(fuente: CanvasImageSource): Promise<{ rawValue: string }[]> };
type ClaseDetector = new (opciones?: { formats?: string[] }) => Detector;

const FORMATOS = ["ean_13", "ean_8", "upc_a", "upc_e", "code_128", "code_39", "itf", "qr_code"];

export function lectorDisponible(): boolean {
  return typeof window !== "undefined" && "BarcodeDetector" in window && !!navigator.mediaDevices?.getUserMedia;
}

export function LectorCodigo({ onCodigo, aviso }: { onCodigo: (codigo: string) => boolean; aviso: string | null }) {
  const video = useRef<HTMLVideoElement>(null);
  const [estado, setEstado] = useState<"iniciando" | "listo" | "error">("iniciando");
  const [error, setError] = useState("");
  const alCodigo = useRef(onCodigo);
  useEffect(() => {
    alCodigo.current = onCodigo;
  }, [onCodigo]);

  useEffect(() => {
    let flujo: MediaStream | null = null;
    let activo = true;
    let ultimo = { codigo: "", en: 0 };

    (async () => {
      try {
        const Clase = (window as unknown as { BarcodeDetector: ClaseDetector }).BarcodeDetector;
        const detector = new Clase({ formats: FORMATOS });
        flujo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
        if (!activo || !video.current) return;
        video.current.srcObject = flujo;
        await video.current.play();
        setEstado("listo");

        const leer = async () => {
          if (!activo || !video.current) return;
          try {
            const [hallado] = await detector.detect(video.current);
            const ahora = Date.now();
            // Evita leer el mismo código varias veces mientras sigue frente a la cámara.
            if (hallado?.rawValue && (hallado.rawValue !== ultimo.codigo || ahora - ultimo.en > 2000)) {
              ultimo = { codigo: hallado.rawValue, en: ahora };
              alCodigo.current(hallado.rawValue);
            }
          } catch {}
          if (activo) window.setTimeout(leer, 250);
        };
        leer();
      } catch (e) {
        setEstado("error");
        setError(
          e instanceof DOMException && e.name === "NotAllowedError"
            ? "Da permiso a la cámara en tu navegador para escanear."
            : "No se pudo abrir la cámara.",
        );
      }
    })();

    return () => {
      activo = false;
      flujo?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return (
    <div className="space-y-3 pb-2">
      <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-black">
        <video ref={video} muted playsInline className="size-full object-cover" />
        {estado === "listo" && <div aria-hidden className="pointer-events-none absolute inset-x-8 top-1/2 h-0.5 -translate-y-1/2 bg-red-500/80 shadow-[0_0_8px_red]" />}
        {estado === "iniciando" && (
          <div className="absolute inset-0 flex items-center justify-center text-white">
            <Loader2 className="size-6 animate-spin" aria-hidden />
            <span className="sr-only">Abriendo la cámara…</span>
          </div>
        )}
      </div>
      <p className="text-muted-foreground min-h-5 text-center text-sm" aria-live="polite">
        {estado === "error" ? error : (aviso ?? "Apunta al código de barras. Puedes escanear varios seguidos.")}
      </p>
    </div>
  );
}
