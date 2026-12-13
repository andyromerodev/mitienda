"use client";

import { useState } from "react";
import { Check, Copy, Download, MessageCircle, Printer, QrCode, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";

type Props = {
  nombre: string;
  url: string;
  /** SVG del cartel A4 y del código solo, ya armados en el servidor. */
  cartel: { svg: string; ancho: number; alto: number };
  qr: { svg: string; lado: number };
  archivo: string;
};

const dataUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

/** Dibuja el SVG en un canvas y lo devuelve como PNG (WhatsApp y las imprentas no aceptan SVG). */
async function aPng(svg: string, ancho: number, alto: number): Promise<Blob> {
  const img = new Image();
  img.decoding = "sync";
  await new Promise<void>((ok, error) => {
    img.onload = () => ok();
    img.onerror = () => error(new Error("No se pudo dibujar la imagen"));
    img.src = dataUrl(svg);
  });
  const canvas = document.createElement("canvas");
  canvas.width = ancho;
  canvas.height = alto;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0, ancho, alto);
  return new Promise((ok, error) => canvas.toBlob((b) => (b ? ok(b) : error(new Error("PNG vacío"))), "image/png"));
}

function descargar(blob: Blob, nombre: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = nombre;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}

export function CompartirTienda({ nombre, url, cartel, qr, archivo }: Props) {
  const [copiado, setCopiado] = useState(false);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const textoCompartir = `Mira el catálogo de ${nombre}: ${url}`;

  async function accion(clave: string, fn: () => Promise<void>) {
    setError(null);
    setOcupado(clave);
    try {
      await fn();
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError("No se pudo completar. Inténtalo otra vez.");
    } finally {
      setOcupado(null);
    }
  }

  const copiar = () =>
    accion("copiar", async () => {
      await navigator.clipboard.writeText(url);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    });

  const descargarCartel = () =>
    accion("cartel", async () => descargar(await aPng(cartel.svg, cartel.ancho, cartel.alto), `cartel-${archivo}.png`));

  const descargarQr = () => accion("qr", async () => descargar(await aPng(qr.svg, qr.lado, qr.lado), `qr-${archivo}.png`));

  // En el celular: manda la imagen del cartel a WhatsApp, estados, Instagram…
  const compartirImagen = () =>
    accion("compartir", async () => {
      const png = await aPng(cartel.svg, cartel.ancho, cartel.alto);
      const file = new File([png], `cartel-${archivo}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text: textoCompartir });
      else if (navigator.share) await navigator.share({ title: nombre, text: textoCompartir, url });
      else descargar(png, file.name);
    });

  // Iframe oculto con solo el cartel: se imprime en una hoja A4 sin el menú del panel.
  const imprimir = () =>
    accion("imprimir", async () => {
      const marco = document.createElement("iframe");
      marco.setAttribute("aria-hidden", "true");
      marco.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;";
      marco.srcdoc = `<!doctype html><html><head><title>Cartel ${nombre.replace(/</g, "")}</title><style>@page{size:A4;margin:0}html,body{margin:0;height:100%}svg{display:block;width:100%;height:100vh}</style></head><body>${cartel.svg.replace(/width="\d+" height="\d+"/, 'preserveAspectRatio="xMidYMid meet"')}</body></html>`;
      await new Promise<void>((ok) => {
        marco.onload = () => ok();
        document.body.append(marco);
      });
      marco.contentWindow?.focus();
      marco.contentWindow?.print();
      setTimeout(() => marco.remove(), 60_000);
    });

  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,320px)_1fr]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={dataUrl(cartel.svg)}
        alt={`Cartel con el código QR de ${nombre}`}
        width={cartel.ancho}
        height={cartel.alto}
        className="order-last mx-auto h-auto w-full max-w-[240px] rounded-xl border shadow-sm md:order-first md:max-w-xs"
      />
      <div className="min-w-0 space-y-6">
        <section className="space-y-2">
          <h2 className="font-medium">Enlace de tu vitrina</h2>
          <div className="flex min-w-0 items-center gap-2">
            <code className="bg-muted min-w-0 flex-1 truncate rounded-md px-3 py-2.5 text-sm">{url.replace(/^https?:\/\//, "")}</code>
            <Button type="button" variant="outline" onClick={copiar} aria-live="polite">
              {copiado ? <Check aria-hidden /> : <Copy aria-hidden />} {copiado ? "Copiado" : "Copiar"}
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild className="bg-green-700 text-white hover:bg-green-800">
              <a href={`https://wa.me/?text=${encodeURIComponent(textoCompartir)}`} target="_blank" rel="noreferrer">
                <MessageCircle aria-hidden /> Enviar por WhatsApp
              </a>
            </Button>
            <Button asChild variant="outline">
              <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noreferrer">
                <Share2 aria-hidden /> Publicar en Facebook
              </a>
            </Button>
          </div>
        </section>
        <section className="space-y-2">
          <h2 className="font-medium">Cartel con código QR</h2>
          <p className="text-muted-foreground text-sm">
            Imprímelo y pégalo en el mostrador o la puerta. Tus clientes lo escanean con la cámara y ven tu catálogo.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={imprimir} disabled={ocupado !== null}>
              <Printer aria-hidden /> Imprimir cartel
            </Button>
            <Button type="button" variant="outline" onClick={descargarCartel} disabled={ocupado !== null}>
              <Download aria-hidden /> Descargar cartel
            </Button>
            <Button type="button" variant="outline" onClick={descargarQr} disabled={ocupado !== null}>
              <QrCode aria-hidden /> Solo el código
            </Button>
            <Button type="button" variant="outline" onClick={compartirImagen} disabled={ocupado !== null} className="md:hidden">
              <Share2 aria-hidden /> Compartir imagen
            </Button>
          </div>
          {error && (
            <p role="alert" className="text-destructive text-sm">
              {error}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
