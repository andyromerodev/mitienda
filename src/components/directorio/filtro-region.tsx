"use client";

import { useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SelectorRegion } from "@/components/selector-region";
import { Selector } from "@/components/ui/selector";
import { COUNTRY_LIST, type CountryCode } from "@/lib/countries";
import { cn } from "@/lib/utils";

const TODOS = "todos";

/** Country + region filter for Clasificados and Ofertas: updates URL and resets to page 1. */
export function FiltroRegion({
  pais,
  dep,
  prov,
  dist,
}: {
  pais?: CountryCode;
  dep?: string;
  prov?: string;
  dist?: string;
}) {
  const router = useRouter();
  const ruta = usePathname();
  const params = useSearchParams();
  const [cargando, iniciar] = useTransition();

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

  return (
    <div className={cn("grid gap-2 transition-opacity sm:grid-cols-[11rem_1fr]", cargando && "opacity-60")}>
      <Selector
        aria-label="País"
        opciones={[
          { valor: TODOS, etiqueta: "Todos los países" },
          ...COUNTRY_LIST.map((c) => ({ valor: c.code, etiqueta: c.name })),
        ]}
        value={pais ?? TODOS}
        onValueChange={(v) =>
          navegar({
            pais: v === TODOS ? undefined : v,
            dep: undefined,
            prov: undefined,
            dist: undefined,
          })
        }
      />
      <SelectorRegion
        key={`reg-${pais ?? "PE"}`}
        pais={pais ?? "PE"}
        valor={{ dep, prov, dist }}
        alCambiar={(r) =>
          navegar({
            pais: pais ?? "PE",
            dep: r.dep,
            prov: r.prov,
            dist: r.dist,
          })
        }
      />
    </div>
  );
}
