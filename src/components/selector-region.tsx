"use client";

import { useMemo, useState } from "react";
import { Selector } from "@/components/ui/selector";
import { departamentos, distritos, provincias, type Lugar } from "@/lib/ubigeo";
import { cn } from "@/lib/utils";

const TODOS = "todos";

export type Region = { dep?: string; prov?: string; dist?: string };

const opciones = (lista: Lugar[], todos?: string) => [
  ...(todos ? [{ valor: TODOS, etiqueta: todos }] : []),
  ...lista.map((l) => ({ valor: l.codigo, etiqueta: l.nombre })),
];

/**
 * Departamento → provincia → distrito con el ubigeo INEI.
 * - En un formulario (`nombres`), envía los códigos en inputs ocultos.
 * - Como filtro (`alCambiar`), avisa cada cambio y agrega la opción "Todo el Perú / Todas".
 */
export function SelectorRegion({
  valor,
  nombres,
  alCambiar,
  className,
}: {
  valor?: Region;
  nombres?: { dep: string; prov: string; dist: string };
  alCambiar?: (r: Region) => void;
  className?: string;
}) {
  const [region, setRegion] = useState<Region>(valor ?? {});
  const filtro = !!alCambiar;
  const deps = useMemo(() => departamentos(), []);
  const provs = useMemo(() => provincias(region.dep), [region.dep]);
  const dists = useMemo(() => distritos(region.prov), [region.prov]);

  function cambiar(r: Region) {
    setRegion(r);
    alCambiar?.(r);
  }
  const leer = (v: string) => (v === TODOS ? undefined : v);

  return (
    <div className={cn("grid gap-2 sm:grid-cols-3", className)}>
      <Selector
        aria-label="Departamento"
        opciones={opciones(deps, filtro ? "Todo el Perú" : undefined)}
        value={region.dep ?? (filtro ? TODOS : "")}
        placeholder="Departamento"
        onValueChange={(v) => cambiar({ dep: leer(v) })}
      />
      {/* Como filtro, en el celular solo mostramos el siguiente nivel cuando ya se eligió el anterior. */}
      <Selector
        className={cn(filtro && !region.dep && "max-sm:hidden")}
        key={`p${region.dep}`}
        aria-label="Provincia"
        opciones={opciones(provs, filtro ? "Todas las provincias" : undefined)}
        value={region.prov ?? (filtro && region.dep ? TODOS : "")}
        placeholder="Provincia"
        disabled={!region.dep}
        onValueChange={(v) => cambiar({ dep: region.dep, prov: leer(v) })}
      />
      <Selector
        className={cn(filtro && !region.prov && "max-sm:hidden")}
        key={`d${region.prov}`}
        aria-label="Distrito"
        opciones={opciones(dists, filtro ? "Todos los distritos" : undefined)}
        value={region.dist ?? (filtro && region.prov ? TODOS : "")}
        placeholder="Distrito"
        disabled={!region.prov}
        onValueChange={(v) => cambiar({ dep: region.dep, prov: region.prov, dist: leer(v) })}
      />
      {nombres && (
        <>
          <input type="hidden" name={nombres.dep} value={region.dep ?? ""} />
          <input type="hidden" name={nombres.prov} value={region.prov ?? ""} />
          <input type="hidden" name={nombres.dist} value={region.dist ?? ""} />
        </>
      )}
    </div>
  );
}
