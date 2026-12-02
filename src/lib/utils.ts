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

/**
 * Rubros de tienda. La clave se guarda en tiendas.rubro (texto libre en la base),
 * así que agregar uno nuevo no necesita migración. No cambies claves existentes.
 */
export const RUBROS = {
  minimarket: { nombre: "Minimarket / bodega", atributos: "contenido: 1 L\npresentación: botella" },
  botica: { nombre: "Farmacia / botica", atributos: "presentación: caja x 10 tabletas\nlaboratorio: Genfar" },
  ropa: { nombre: "Ropa y calzado", atributos: "material: algodón\ngénero: unisex" },
  belleza: { nombre: "Belleza y cosméticos", atributos: "contenido: 250 ml\ntipo de piel: mixta" },
  joyeria: { nombre: "Joyería y accesorios", atributos: "material: plata 950\ntalla: 7" },
  repuestos: { nombre: "Repuestos moto / auto", atributos: "compatible con: Honda CG 125\naño: 2015-2022\ncódigo OEM: 12345" },
  ferreteria: { nombre: "Ferretería y construcción", atributos: "medida: 1/2\"\nmaterial: acero" },
  tecnologia: { nombre: "Tecnología y celulares", atributos: "garantía: 12 meses\nmodelo: X100" },
  libreria: { nombre: "Librería y útiles", atributos: "marca: Faber-Castell\npresentación: caja x 12" },
  jugueteria: { nombre: "Juguetería", atributos: "edad: 3+ años\nmaterial: plástico" },
  hogar: { nombre: "Hogar y bazar", atributos: "material: vidrio\nmedidas: 30 x 20 cm" },
  mascotas: { nombre: "Mascotas / veterinaria", atributos: "especie: perro\npeso: 15 kg" },
  panaderia: { nombre: "Panadería y pastelería", atributos: "porciones: 12\nsabor: chocolate" },
  restaurante: { nombre: "Restaurante y comidas", atributos: "porción: personal\nincluye: papas y ensalada" },
  licoreria: { nombre: "Licorería", atributos: "contenido: 750 ml\ngrado: 40°" },
  deportes: { nombre: "Deportes", atributos: "talla: M\ndeporte: fútbol" },
  agro: { nombre: "Agro y semillas", atributos: "presentación: saco 50 kg\nuso: abono" },
  regalos: { nombre: "Florería y regalos", atributos: "tamaño: mediano\nocasión: cumpleaños" },
  otro: { nombre: "Otro", atributos: "" },
} as const;

export type Rubro = keyof typeof RUBROS;

/** Nombre legible del rubro; si la clave no existe, devuelve la clave tal cual. */
export function nombreRubro(rubro: string | null | undefined): string {
  return rubro && rubro in RUBROS ? RUBROS[rubro as Rubro].nombre : (rubro ?? "-");
}
