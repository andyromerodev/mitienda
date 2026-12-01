import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** "Llanta Pirelli 90/90-18" -> "llanta-pirelli-90-90-18" */
export function slugify(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function formatoMoneda(valor: string | number | null | undefined, moneda = "PEN"): string {
  const n = typeof valor === "string" ? Number(valor) : (valor ?? 0);
  return new Intl.NumberFormat("es-PE", { style: "currency", currency: moneda }).format(n);
}

export function formatoFecha(fecha: Date | string | null | undefined): string {
  if (!fecha) return "-";
  return new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeZone: "America/Lima" }).format(new Date(fecha));
}

/**
 * Convierte texto con una línea por atributo ("talla: M") en un objeto.
 * Así cada rubro define sus propios atributos sin cambiar el esquema.
 */
export function parseAtributos(texto: string | null | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  for (const linea of (texto ?? "").split("\n")) {
    const i = linea.indexOf(":");
    if (i <= 0) continue;
    const clave = linea.slice(0, i).trim();
    const valor = linea.slice(i + 1).trim();
    if (clave && valor) out[clave] = valor;
  }
  return out;
}

export function atributosATexto(attrs: Record<string, string> | null | undefined): string {
  return Object.entries(attrs ?? {})
    .map(([k, v]) => `${k}: ${v}`)
    .join("\n");
}

export const RUBROS = {
  minimarket: { nombre: "Minimarket / bodega", atributos: "contenido: 1 L\npresentación: botella" },
  ropa: { nombre: "Ropa y calzado", atributos: "material: algodón\ngénero: unisex" },
  repuestos: { nombre: "Repuestos moto / auto", atributos: "compatible con: Honda CG 125\naño: 2015-2022\ncódigo OEM: 12345" },
  ferreteria: { nombre: "Ferretería", atributos: "medida: 1/2\"\nmaterial: acero" },
  tecnologia: { nombre: "Tecnología", atributos: "garantía: 12 meses\nmodelo: X100" },
  otro: { nombre: "Otro", atributos: "" },
} as const;

export type Rubro = keyof typeof RUBROS;
