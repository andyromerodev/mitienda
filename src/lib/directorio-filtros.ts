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
  /** Optional public price range bounds. */
  min?: number;
  max?: number;
  /** Optional store slug filter for store vitrina products. */
  tienda?: string;
  /** Optional list of product UUIDs for hydrating saved favorites/cart items. */
  ids?: string[];
  pag: number;
};

const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_IDS = 100;

function parseIds(raw: string | undefined): string[] | undefined {
  if (!raw) return undefined;
  const seen = new Set<string>();
  for (const part of raw.split(",")) {
    const id = part.trim().toLowerCase();
    if (UUID_PATTERN.test(id)) {
      seen.add(id);
      if (seen.size >= MAX_IDS) break;
    }
  }
  return seen.size > 0 ? Array.from(seen) : undefined;
}

function parseBound(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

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
  const rawMin = parseBound(uno(p.min));
  const rawMax = parseBound(uno(p.max));
  const [min, max] = rawMin !== undefined && rawMax !== undefined && rawMin > rawMax ? [rawMax, rawMin] : [rawMin, rawMax];
  const rawTienda = uno(p.tienda);
  const tienda = rawTienda && SLUG_PATTERN.test(rawTienda) ? rawTienda : undefined;
  const ids = parseIds(uno(p.ids));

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
    min,
    max,
    tienda,
    ids,
    pag,
  };
}
