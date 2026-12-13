import { UBIGEO_DATOS } from "./ubigeo-datos";

export type Lugar = { codigo: string; nombre: string };

type Indice = {
  nombres: Map<string, string>;
  departamentos: Lugar[];
  hijos: Map<string, Lugar[]>;
};

let indice: Indice | null = null;

/** Arma el índice una sola vez por proceso (o por pestaña en el navegador). */
function cargar(): Indice {
  if (indice) return indice;
  const nombres = new Map<string, string>();
  const departamentos: Lugar[] = [];
  const hijos = new Map<string, Lugar[]>();
  for (const parte of UBIGEO_DATOS.split("|")) {
    const m = /^(\d+)(.*)$/.exec(parte);
    if (!m) continue;
    const [, codigo, nombre] = m;
    nombres.set(codigo, nombre);
    if (codigo.length === 2) {
      departamentos.push({ codigo, nombre });
    } else {
      const padre = codigo.slice(0, codigo.length - 2);
      const lista = hijos.get(padre) ?? [];
      lista.push({ codigo, nombre });
      hijos.set(padre, lista);
    }
  }
  const orden = (a: Lugar, b: Lugar) => a.nombre.localeCompare(b.nombre, "es");
  departamentos.sort(orden);
  for (const lista of hijos.values()) lista.sort(orden);
  indice = { nombres, departamentos, hijos };
  return indice;
}

export function departamentos(): Lugar[] {
  return cargar().departamentos;
}

/** Provincias de un departamento (código de 2 dígitos). */
export function provincias(departamento: string | null | undefined): Lugar[] {
  return departamento ? (cargar().hijos.get(departamento) ?? []) : [];
}

/** Distritos de una provincia (código de 4 dígitos). */
export function distritos(provincia: string | null | undefined): Lugar[] {
  return provincia ? (cargar().hijos.get(provincia) ?? []) : [];
}

export function nombreLugar(codigo: string | null | undefined): string | null {
  return codigo ? (cargar().nombres.get(codigo) ?? null) : null;
}

/** ¿El código existe y tiene el largo esperado (2, 4 o 6)? */
export function codigoValido(codigo: string | null | undefined, largo: 2 | 4 | 6): boolean {
  return !!codigo && codigo.length === largo && cargar().nombres.has(codigo);
}

/** "Miraflores, Lima" / "Lima, Lima" / "Arequipa". Para tarjetas del directorio. */
export function ubicacionCorta(t: { departamento?: string | null; provincia?: string | null; distrito?: string | null }): string | null {
  const distrito = nombreLugar(t.distrito);
  const provincia = nombreLugar(t.provincia);
  const departamento = nombreLugar(t.departamento);
  if (distrito && provincia) return `${distrito}, ${provincia}`;
  if (provincia && departamento) return provincia === departamento ? provincia : `${provincia}, ${departamento}`;
  return departamento;
}
