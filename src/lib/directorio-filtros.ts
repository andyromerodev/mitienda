import { isValidCountry, type CountryCode } from "./countries";
import { normalizeRegionForCountry } from "./locations";
import { RUBROS } from "./utils";

/** Página máxima que se atiende: evita OFFSET enormes sobre Neon. */
export const MAX_PAGINA = 50;

export type Filtros = {
  pais?: CountryCode;
  rubro?: string;
  dep?: string;
  prov?: string;
  dist?: string;
  q?: string;
  pag: number;
};

type Parametros = Record<string, string | string[] | undefined>;

const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;

/** Lee y limpia los filtros de la URL. Lo que no es válido se ignora. */
export function leerFiltros(p: Parametros): Filtros {
  const rawPais = uno(p.pais);
  const pais = isValidCountry(rawPais) ? rawPais : undefined;
  const regionCountry: CountryCode = pais ?? "PE";

  const { departamento, provincia, distrito } = normalizeRegionForCountry(
    regionCountry,
    uno(p.dep),
    uno(p.prov),
    uno(p.dist),
  );
  const rubro = uno(p.rubro);
  const pag = Math.min(MAX_PAGINA, Math.max(1, Number.parseInt(uno(p.pag) ?? "1", 10) || 1));

  return {
    pais,
    rubro: rubro && rubro in RUBROS ? rubro : undefined,
    dep: departamento ?? undefined,
    prov: provincia ?? undefined,
    dist: distrito ?? undefined,
    q: uno(p.q)?.slice(0, 80),
    pag,
  };
}
