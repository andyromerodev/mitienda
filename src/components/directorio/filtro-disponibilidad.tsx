"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { MapPin } from "lucide-react";
import { RADIOS_KM } from "@/lib/geo";
import { cn } from "@/lib/utils";

/** Distance and in-stock filters. Distance uses the browser location and stays in the URL. */
export function FiltroDisponibilidad({
  lat,
  lng,
  km,
  stock,
}: {
  lat?: number;
  lng?: number;
  km?: number;
  stock?: boolean;
}) {
  const router = useRouter();
  const ruta = usePathname();
  const params = useSearchParams();
  const [cargando, iniciar] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const activo = lat != null && lng != null && km != null;

  function navegar(updates: Record<string, string | undefined>) {
    const p = new URLSearchParams(params);
    for (const [k, v] of Object.entries(updates)) {
      if (v) p.set(k, v);
      else p.delete(k);
    }
    p.delete("pag");
    const qs = p.toString();
    iniciar(() => router.push(qs ? `${ruta}?${qs}` : ruta, { scroll: false }));
  }

  function pedirUbicacion() {
    setError(null);
    if (!navigator.geolocation) {
      setError("Tu navegador no puede compartir la ubicación.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        navegar({
          lat: pos.coords.latitude.toFixed(6),
          lng: pos.coords.longitude.toFixed(6),
          km: String(km ?? 10),
        }),
      () => setError("No pudimos usar tu ubicación. Revisa el permiso del navegador."),
      { enableHighAccuracy: false, timeout: 8000 },
    );
  }

  return (
    <div className={cn("flex flex-wrap items-center gap-2", cargando && "opacity-60")}>
      <button
        type="button"
        onClick={pedirUbicacion}
        className={cn(
          "inline-flex h-12 items-center gap-2 rounded-full px-4 text-sm",
          activo ? "bg-foreground text-background" : "bg-muted",
        )}
      >
        <MapPin className="size-4" />
        {activo ? `A ${km} km` : "Cerca de mí"}
      </button>
      {activo && (
        <>
          <label className="sr-only" htmlFor="radio-km">
            Distancia
          </label>
          <select
            id="radio-km"
            value={String(km)}
            onChange={(e) => navegar({ km: e.target.value })}
            className="border-input bg-background h-12 rounded-full border px-3 text-sm"
          >
            {RADIOS_KM.map((n) => (
              <option key={n} value={n}>
                {n} km
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => navegar({ lat: undefined, lng: undefined, km: undefined })}
            className="text-muted-foreground h-12 px-3 text-sm"
          >
            Quitar distancia
          </button>
        </>
      )}
      <button
        type="button"
        aria-pressed={!!stock}
        onClick={() => navegar({ stock: stock ? undefined : "1" })}
        className={cn("inline-flex h-12 items-center rounded-full px-4 text-sm", stock ? "bg-foreground text-background" : "bg-muted")}
      >
        Solo con stock
      </button>
      {error && <p className="text-destructive w-full text-sm">{error}</p>}
    </div>
  );
}
