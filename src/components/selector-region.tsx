"use client";

import { useMemo, useState } from "react";
import { Selector } from "@/components/ui/selector";
import { getCountryConfig } from "@/lib/countries";
import { secondLevelLocations, thirdLevelLocations, topLevelLocations } from "@/lib/locations";
import { type Lugar } from "@/lib/ubigeo";
import { cn } from "@/lib/utils";

const TODOS = "todos";

export type Region = { dep?: string; prov?: string; dist?: string };

const opciones = (lista: Lugar[], todos?: string) => [
  ...(todos ? [{ valor: TODOS, etiqueta: todos }] : []),
  ...lista.map((l) => ({ valor: l.codigo, etiqueta: l.nombre })),
];

/**
 * Hierarchical location selector per country:
 * - PE: Departamento -> Provincia -> Distrito (INEI ubigeo)
 * - CU: Provincia -> Municipio
 */
export function SelectorRegion({
  pais = "PE",
  valor,
  nombres,
  alCambiar,
  className,
}: {
  pais?: string | null;
  valor?: Region;
  nombres?: { dep: string; prov: string; dist: string };
  alCambiar?: (r: Region) => void;
  className?: string;
}) {
  const [region, setRegion] = useState<Region>(valor ?? {});
  const config = getCountryConfig(pais);
  const tieneTercerNivel = config.locationLevels.length === 3;
  const filtro = !!alCambiar;

  const deps = useMemo(() => topLevelLocations(config.code), [config.code]);
  const provs = useMemo(() => secondLevelLocations(config.code, region.dep), [config.code, region.dep]);
  const dists = useMemo(
    () => (tieneTercerNivel ? thirdLevelLocations(config.code, region.prov) : []),
    [config.code, region.prov, tieneTercerNivel],
  );

  function cambiar(r: Region) {
    setRegion(r);
    alCambiar?.(r);
  }
  const leer = (v: string) => (v === TODOS ? undefined : v);

  const [label1, label2, label3] = config.locationLevels;

  return (
    <div className={cn("grid gap-2", tieneTercerNivel ? "sm:grid-cols-3" : "sm:grid-cols-2", className)}>
      <Selector
        aria-label={label1}
        opciones={opciones(deps, filtro ? `Todo ${config.name}` : undefined)}
        value={region.dep ?? (filtro ? TODOS : "")}
        placeholder={label1}
        onValueChange={(v) => cambiar({ dep: leer(v) })}
      />
      {/* Como filtro, en el celular solo mostramos el siguiente nivel cuando ya se eligió el anterior. */}
      <Selector
        className={cn(filtro && !region.dep && "max-sm:hidden")}
        key={`p${config.code}${region.dep}`}
        aria-label={label2}
        opciones={opciones(provs, filtro ? `Todos (${label2.toLowerCase()})` : undefined)}
        value={region.prov ?? (filtro && region.dep ? TODOS : "")}
        placeholder={label2}
        disabled={!region.dep}
        onValueChange={(v) => cambiar({ dep: region.dep, prov: leer(v) })}
      />
      {tieneTercerNivel && label3 && (
        <Selector
          className={cn(filtro && !region.prov && "max-sm:hidden")}
          key={`d${config.code}${region.prov}`}
          aria-label={label3}
          opciones={opciones(dists, filtro ? `Todos (${label3.toLowerCase()})` : undefined)}
          value={region.dist ?? (filtro && region.prov ? TODOS : "")}
          placeholder={label3}
          disabled={!region.prov}
          onValueChange={(v) => cambiar({ dep: region.dep, prov: region.prov, dist: leer(v) })}
        />
      )}
      {nombres && (
        <>
          <input type="hidden" name={nombres.dep} value={region.dep ?? ""} />
          <input type="hidden" name={nombres.prov} value={region.prov ?? ""} />
          <input type="hidden" name={nombres.dist} value={tieneTercerNivel ? (region.dist ?? "") : ""} />
        </>
      )}
    </div>
  );
}
