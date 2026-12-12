"use client";

import { useState } from "react";
import { Campo } from "@/components/campo";
import { SelectorRegion } from "@/components/selector-region";
import { Selector } from "@/components/ui/selector";
import { COUNTRY_LIST, getCountryConfig, isValidCurrencyForCountry, type CountryCode } from "@/lib/countries";

/**
 * Country, currency, and hierarchical location fields kept in sync inside store settings.
 */
export function ConfiguracionRegional({
  paisInicial,
  monedaInicial,
  departamento,
  provincia,
  distrito,
}: {
  paisInicial?: string | null;
  monedaInicial?: string | null;
  departamento?: string | null;
  provincia?: string | null;
  distrito?: string | null;
}) {
  const inicial = getCountryConfig(paisInicial);
  const [pais, setPais] = useState<CountryCode>(inicial.code);
  const [moneda, setMoneda] = useState<string>(
    isValidCurrencyForCountry(monedaInicial, inicial.code) ? monedaInicial! : inicial.defaultCurrency,
  );

  const config = getCountryConfig(pais);

  function cambiarPais(nuevo: string) {
    const next = getCountryConfig(nuevo);
    setPais(next.code);
    if (!isValidCurrencyForCountry(moneda, next.code)) {
      setMoneda(next.defaultCurrency);
    }
  }

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo label="País" htmlFor="pais">
          <Selector
            aria-label="País"
            value={pais}
            opciones={COUNTRY_LIST.map((c) => ({ valor: c.code, etiqueta: c.name }))}
            onValueChange={cambiarPais}
          />
          <input type="hidden" name="pais" value={pais} />
        </Campo>
        <Campo label="Moneda" htmlFor="moneda">
          <Selector
            key={`moneda-${pais}`}
            aria-label="Moneda"
            value={moneda}
            opciones={config.currencies.map((m) => ({ valor: m, etiqueta: m }))}
            onValueChange={setMoneda}
          />
          <input type="hidden" name="moneda" value={moneda} />
        </Campo>
      </div>
      <Campo
        label="Ubicación"
        ayuda={`Así te encuentran en Clasificados y Ofertas por ${config.locationLevels.map((l) => l.toLowerCase()).join(", ")}.`}
      >
        <SelectorRegion
          key={`region-${pais}`}
          pais={pais}
          valor={
            pais === inicial.code
              ? { dep: departamento ?? undefined, prov: provincia ?? undefined, dist: distrito ?? undefined }
              : {}
          }
          nombres={{ dep: "departamento", prov: "provincia", dist: "distrito" }}
        />
      </Campo>
    </>
  );
}
