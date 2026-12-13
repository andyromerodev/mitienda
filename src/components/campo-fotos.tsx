"use client";

import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { ImagePlus, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";

const TIPOS = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const MAX_BYTES = 5 * 1024 * 1024; // igual que el servidor (lib/storage.ts)
const LADO_MAX = 1600; // px: suficiente para la vitrina y mucho más liviano que una foto de celular

type Foto = { id: string; archivo: File; vista: string };

/**
 * Selector de fotos con vista previa. Antes de enviar achica cada foto
 * (máx. 1600 px, WEBP/JPEG) para que la subida sea rápida y no choque con
 * el límite de 5 MB. Mientras el formulario se envía, cada miniatura muestra
 * un indicador de carga.
 */
export function CampoFotos({ name = "imagenes", required = false }: { name?: string; required?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [fotos, setFotos] = useState<Foto[]>([]);
  const [preparando, setPreparando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const { pending } = useFormStatus();

  // Pasa la lista de fotos al <input type="file"> real, que es lo que se envía.
  function sincronizar(lista: Foto[]) {
    if (!input.current) return;
    const dt = new DataTransfer();
    lista.forEach((f) => dt.items.add(f.archivo));
    input.current.files = dt.files;
  }

  // Al terminar con éxito, React reinicia el formulario: limpiamos las miniaturas.
  useEffect(() => {
    const form = input.current?.form;
    if (!form) return;
    const limpiar = () => setFotos((prev) => (prev.forEach((f) => URL.revokeObjectURL(f.vista)), []));
    form.addEventListener("reset", limpiar);
    return () => form.removeEventListener("reset", limpiar);
  }, []);

  async function elegir(e: React.ChangeEvent<HTMLInputElement>) {
    const elegidos = Array.from(e.target.files ?? []);
    if (elegidos.length === 0) return sincronizar(fotos);
    setAviso(null);
    setPreparando(true);
    const nuevas: Foto[] = [];
    const rechazadas: string[] = [];
    for (const archivo of elegidos) {
      if (!TIPOS.includes(archivo.type)) {
        rechazadas.push(`${archivo.name} (formato no permitido)`);
        continue;
      }
      const listo = await achicar(archivo);
      if (listo.size > MAX_BYTES) {
        rechazadas.push(`${archivo.name} (pesa más de 5 MB)`);
        continue;
      }
      nuevas.push({ id: crypto.randomUUID(), archivo: listo, vista: URL.createObjectURL(listo) });
    }
    const lista = [...fotos, ...nuevas];
    setFotos(lista);
    sincronizar(lista);
    setPreparando(false);
    if (rechazadas.length) setAviso(`No se agregaron: ${rechazadas.join(", ")}.`);
  }

  function quitar(id: string) {
    const lista = fotos.filter((f) => f.id !== id);
    const quitada = fotos.find((f) => f.id === id);
    if (quitada) URL.revokeObjectURL(quitada.vista);
    setFotos(lista);
    sincronizar(lista);
  }

  return (
    <div className="space-y-3">
      {fotos.length > 0 && (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
          {fotos.map((f) => (
            <div key={f.id} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={f.vista} alt="" className={cn("aspect-square w-full rounded-md border object-cover", pending && "opacity-50")} />
              {pending ? (
                <div className="absolute inset-0 flex items-center justify-center">
                  <Loader2 className="size-6 animate-spin" />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => quitar(f.id)}
                  aria-label="Quitar foto"
                  className="bg-background/90 absolute top-1 right-1 rounded-full border p-0.5 shadow-sm"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      <label
        className={cn(
          "hover:bg-muted/50 flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed p-4 text-sm",
          (pending || preparando) && "pointer-events-none opacity-60",
        )}
      >
        {preparando ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" />}
        {preparando ? "Preparando fotos…" : pending ? "Subiendo fotos…" : fotos.length ? "Agregar más fotos" : "Elegir fotos"}
        <input
          ref={input}
          name={name}
          type="file"
          accept={TIPOS.join(",")}
          multiple
          required={required && fotos.length === 0}
          onChange={elegir}
          className="sr-only"
        />
      </label>
      {aviso && <p className="text-destructive text-xs">{aviso}</p>}
    </div>
  );
}

/** Reduce la foto a LADO_MAX px. Si no se puede (formato raro, navegador viejo), devuelve la original. */
async function achicar(archivo: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(archivo);
    const escala = Math.min(1, LADO_MAX / Math.max(bitmap.width, bitmap.height));
    if (escala === 1 && archivo.size < 800 * 1024) {
      bitmap.close();
      return archivo; // ya es chica
    }
    const ancho = Math.round(bitmap.width * escala);
    const alto = Math.round(bitmap.height * escala);
    const canvas = document.createElement("canvas");
    canvas.width = ancho;
    canvas.height = alto;
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, ancho, alto);
    bitmap.close();
    const tipo = "image/webp";
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, tipo, 0.85));
    // Safari viejo no exporta WEBP y devuelve PNG: en ese caso usamos JPEG.
    const final = blob && blob.type === tipo ? blob : await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", 0.85));
    if (!final || final.size >= archivo.size) return archivo;
    const ext = final.type === "image/webp" ? "webp" : "jpg";
    return new File([final], archivo.name.replace(/\.[^.]+$/, "") + "." + ext, { type: final.type });
  } catch {
    return archivo;
  }
}
