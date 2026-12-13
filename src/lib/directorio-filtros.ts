import { isValidCountry, type CountryCode } from "./countries";
import { leerPunto } from "./geo";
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
  /** Searcher position. Present only together with `km`. */
  lat?: number;
  lng?: number;
  km?: number;
  /** Products or stores that have stock greater than zero. */
  stock?: boolean;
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
  const punto = leerPunto(uno(p.lat), uno(p.lng), uno(p.km));

  return {
    pais,
    rubro: rubro && rubro in RUBROS ? rubro : undefined,
    dep: departamento ?? undefined,
    prov: provincia ?? undefined,
    dist: distrito ?? undefined,
    q: uno(p.q)?.slice(0, 80),
    lat: punto?.lat,
    lng: punto?.lng,
    km: punto?.km,
    stock: uno(p.stock) === "1" ? true : undefined,
    pag,
  };
}
