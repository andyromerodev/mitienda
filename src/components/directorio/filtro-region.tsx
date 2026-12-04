"use client";

import { useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SelectorRegion } from "@/components/selector-region";
import { cn } from "@/lib/utils";

/** Filtro de región para Clasificados y Ofertas: cambia la URL y vuelve a la página 1. */
export function FiltroRegion({ dep, prov, dist }: { dep?: string; prov?: string; dist?: string }) {
  const router = useRouter();
  const ruta = usePathname();
  const params = useSearchParams();
  const [cargando, iniciar] = useTransition();

  return (
    <SelectorRegion
      className={cn("transition-opacity", cargando && "opacity-60")}
      valor={{ dep, prov, dist }}
      alCambiar={(r) => {
        const p = new URLSearchParams(params);
        for (const [k, v] of Object.entries(r) as [string, string | undefined][]) {
          if (v) p.set(k, v);
          else p.delete(k);
        }
        if (!r.prov) p.delete("prov");
        if (!r.dist) p.delete("dist");
        p.delete("pag");
        const qs = p.toString();
        iniciar(() => router.push(qs ? `${ruta}?${qs}` : ruta, { scroll: false }));
      }}
    />
  );
}
