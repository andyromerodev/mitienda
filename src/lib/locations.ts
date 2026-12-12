import { getCountryConfig } from "./countries";
import { cubaLocationName, cubaMunicipalities, cubaProvinces, isValidCubaCode } from "./cuba-locations";
import { codigoValido, departamentos, distritos, nombreLugar, provincias, ubicacionCorta, type Lugar } from "./ubigeo";

export function topLevelLocations(country?: string | null): Lugar[] {
  return getCountryConfig(country).code === "CU" ? cubaProvinces() : departamentos();
}

export function secondLevelLocations(country: string | null | undefined, parentCode: string | null | undefined): Lugar[] {
  return getCountryConfig(country).code === "CU" ? cubaMunicipalities(parentCode) : provincias(parentCode);
}

export function thirdLevelLocations(country: string | null | undefined, parentCode: string | null | undefined): Lugar[] {
  return getCountryConfig(country).code === "CU" ? [] : distritos(parentCode);
}

export function isValidLocationCode(
  country: string | null | undefined,
  code: string | null | undefined,
  length: 2 | 4 | 6,
): boolean {
  if (getCountryConfig(country).code === "CU") {
    return length === 6 ? false : isValidCubaCode(code, length);
  }
  return codigoValido(code, length);
}

export function locationName(country: string | null | undefined, code: string | null | undefined): string | null {
  return getCountryConfig(country).code === "CU" ? cubaLocationName(code) : nombreLugar(code);
}

export function shortLocationForCountry(
  country: string | null | undefined,
  loc: { departamento?: string | null; provincia?: string | null; distrito?: string | null },
): string | null {
  if (getCountryConfig(country).code === "CU") {
    const prov = cubaLocationName(loc.departamento);
    const mun = cubaLocationName(loc.provincia);
    if (mun && prov) return mun === prov ? prov : `${mun}, ${prov}`;
    return prov;
  }
  return ubicacionCorta(loc);
}

/**
 * Validates and normalizes hierarchical location codes for the given country.
 */
export function normalizeRegionForCountry(
  country: string | null | undefined,
  d?: string,
  p?: string,
  x?: string,
): { departamento: string | null; provincia: string | null; distrito: string | null } {
  const dep = isValidLocationCode(country, d, 2) ? d! : null;
  const prov = dep && isValidLocationCode(country, p, 4) && p!.startsWith(dep) ? p! : null;
  const dist =
    getCountryConfig(country).code === "PE" && prov && isValidLocationCode(country, x, 6) && x!.startsWith(prov)
      ? x!
      : null;
  return { departamento: dep, provincia: prov, distrito: dist };
}
