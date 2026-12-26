// Report periods, kept free of server imports so they can be tested.
export const PERIODOS = {
  dia: { etiqueta: "Día", unidad: "day", cantidad: 14, rango: "los últimos 14 días" },
  semana: { etiqueta: "Semana", unidad: "week", cantidad: 12, rango: "las últimas 12 semanas" },
  mes: { etiqueta: "Mes", unidad: "month", cantidad: 12, rango: "los últimos 12 meses" },
} as const;

export type Periodo = keyof typeof PERIODOS;

export function esPeriodo(valor: unknown): valor is Periodo {
  return typeof valor === "string" && valor in PERIODOS;
}
