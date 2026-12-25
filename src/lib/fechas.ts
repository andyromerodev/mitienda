/** Returns "YYYY-MM-DD" for the given IANA time zone (handles DST such as America/Havana). */
export function todayInTimeZone(timeZone = "America/Lima", now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const year = parts.find((p) => p.type === "year")?.value ?? "1970";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

/** Returns the UTC instant when `date` ("YYYY-MM-DD") starts in `timeZone`. */
export function startOfDayInTimeZone(date: string, timeZone = "America/Lima"): Date {
  const utcMidnight = Date.parse(`${date}T00:00:00Z`);
  // Determine offset at utcMidnight, then refine once in case of DST boundary.
  const offsetAt = (ms: number) => {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      timeZoneName: "longOffset",
      hour12: false,
    }).formatToParts(new Date(ms));
    const tzName = parts.find((p) => p.type === "timeZoneName")?.value ?? "GMT-05:00";
    const m = /^GMT([+-])(\d{2}):(\d{2})$/.exec(tzName);
    if (!m) return 0;
    const sign = m[1] === "+" ? 1 : -1;
    return sign * (Number(m[2]) * 60 + Number(m[3])) * 60_000;
  };
  const firstGuess = utcMidnight - offsetAt(utcMidnight);
  return new Date(utcMidnight - offsetAt(firstGuess));
}

/** Returns the last second of `date` in `timeZone`, or an invalid Date if `date` is not real. */
export function endOfDayInTimeZone(date: string, timeZone = "America/Lima"): Date {
  if (!esFechaValida(date)) return new Date(Number.NaN);
  return new Date(startOfDayInTimeZone(sumarDias(date, 1), timeZone).getTime() - 1000);
}

/** ¿Es "AAAA-MM-DD" una fecha válida? */
export function esFechaValida(fecha: string | undefined | null): fecha is string {
  return !!fecha && /^\d{4}-\d{2}-\d{2}$/.test(fecha) && !Number.isNaN(Date.parse(`${fecha}T00:00:00Z`));
}

/** Suma días a "AAAA-MM-DD". */
export function sumarDias(fecha: string, dias: number): string {
  return new Date(Date.parse(`${fecha}T00:00:00Z`) + dias * 86_400_000).toISOString().slice(0, 10);
}
