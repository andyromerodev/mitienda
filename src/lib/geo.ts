/** Optional store coordinates and a search radius for the public directory. */

export const RADIOS_KM = [1, 5, 10, 25, 50] as const;
export const RADIO_KM_DEFAULT = 10;

export type CoordParse =
  | { ok: true; lat: number | null; lng: number | null }
  | { ok: false; reason: "pair" | "range" };

function enRango(n: number, min: number, max: number): boolean {
  return Number.isFinite(n) && n >= min && n <= max;
}

function redondear(n: number): number {
  return Math.round(n * 1e6) / 1e6;
}

/** Both empty clears the point. One side alone, or a value outside Earth, is rejected. */
export function parseOptionalCoordinates(latRaw?: string | null, lngRaw?: string | null): CoordParse {
  const latText = latRaw?.trim() ?? "";
  const lngText = lngRaw?.trim() ?? "";
  if (!latText && !lngText) return { ok: true, lat: null, lng: null };
  if (!latText || !lngText) return { ok: false, reason: "pair" };
  const lat = Number(latText);
  const lng = Number(lngText);
  if (!enRango(lat, -90, 90) || !enRango(lng, -180, 180)) return { ok: false, reason: "range" };
  return { ok: true, lat: redondear(lat), lng: redondear(lng) };
}

/** A search point from the URL. Invalid or incomplete pairs are ignored. */
export function leerPunto(latRaw?: string, lngRaw?: string, kmRaw?: string): { lat: number; lng: number; km: number } | undefined {
  const parsed = parseOptionalCoordinates(latRaw, lngRaw);
  if (!parsed.ok || parsed.lat == null || parsed.lng == null) return undefined;
  const kmNum = Number(kmRaw);
  const km = (RADIOS_KM as readonly number[]).includes(kmNum) ? kmNum : RADIO_KM_DEFAULT;
  return { lat: parsed.lat, lng: parsed.lng, km };
}
