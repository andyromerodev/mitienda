import qrcode from "qrcode-generator";

/** Margen blanco alrededor del código, en módulos (la norma pide 4 para que lo lean bien). */
const MARGEN = 4;

export type MatrizQr = { trazo: string; lado: number };

/**
 * Código QR como un solo trazo SVG (filas de módulos negros unidos), sin canvas ni imágenes.
 * Corrección "M": aguanta ~15 % de daño, suficiente para un cartel pegado en el local.
 */
export function matrizQr(texto: string): MatrizQr {
  const qr = qrcode(0, "M");
  qr.addData(texto);
  qr.make();
  const n = qr.getModuleCount();
  let trazo = "";
  for (let fila = 0; fila < n; fila++) {
    let col = 0;
    while (col < n) {
      if (!qr.isDark(fila, col)) {
        col++;
        continue;
      }
      const inicio = col;
      while (col < n && qr.isDark(fila, col)) col++;
      trazo += `M${inicio + MARGEN} ${fila + MARGEN}h${col - inicio}v1h-${col - inicio}z`;
    }
  }
  return { trazo, lado: n + MARGEN * 2 };
}

function escaparXml(texto: string): string {
  return texto.replace(/[<>&"']/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[c]!);
}

/** Solo el código, cuadrado, para pegarlo en un diseño propio. */
export function svgQr({ trazo, lado }: MatrizQr, px = 1024): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 ${lado} ${lado}" shape-rendering="crispEdges"><rect width="${lado}" height="${lado}" fill="#fff"/><path d="${trazo}" fill="#000"/></svg>`;
}

/** Parte el nombre en hasta 3 líneas de ~20 caracteres, sin cortar palabras. */
function lineasNombre(nombre: string): string[] {
  const lineas: string[] = [];
  for (const p of nombre.trim().split(/\s+/)) {
    const ultima = lineas.at(-1);
    if (ultima !== undefined && `${ultima} ${p}`.length <= 20) lineas[lineas.length - 1] = `${ultima} ${p}`;
    else lineas.push(p);
  }
  if (lineas.length <= 3) return lineas;
  return [...lineas.slice(0, 2), `${lineas.slice(2).join(" ").slice(0, 19).trim()}…`];
}

export const CARTEL = { ancho: 1240, alto: 1754 } as const; // A4 a 150 ppp

/**
 * Cartel A4 para el local: nombre de la tienda, el código grande y la dirección, centrados en la hoja.
 * Fuente del sistema para que se vea igual al imprimir y al guardarlo como imagen.
 */
export function svgCartel({ nombre, direccion, qr }: { nombre: string; direccion: string; qr: MatrizQr }): string {
  const { ancho, alto } = CARTEL;
  const centro = ancho / 2;
  const fuente = `font-family="ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" text-anchor="middle"`;
  const lineas = lineasNombre(nombre);
  const largo = Math.max(...lineas.map((l) => l.length), 1);
  const tam = Math.round(Math.min(lineas.length > 2 ? 96 : 120, 1900 / largo));
  const tamDir = Math.min(40, Math.round(1900 / Math.max(direccion.length, 1)));

  // Alto del bloque sin el código; el código toma lo que quede (máx. 820) y todo se centra en la hoja.
  const alturas = { etiqueta: 40, nombre: lineas.length * tam * 1.1, sub: 46, dir: tamDir };
  const sinQr = alturas.etiqueta + 50 + alturas.nombre + 40 + alturas.sub + 70 + 90 + alturas.dir;
  const util = { arriba: 100, abajo: alto - 160 }; // debajo queda el pie "Tienda creada con MiTienda"
  const ladoQr = Math.min(820, util.abajo - util.arriba - sinQr - 60);
  const total = sinQr + ladoQr + 60;
  let y = util.arriba + (util.abajo - util.arriba - total) / 2;

  const partes: string[] = [];
  y += alturas.etiqueta;
  partes.push(`<text x="${centro}" y="${y}" font-size="40" font-weight="600" letter-spacing="6" ${fuente} fill="#16a34a">ESCANEA CON TU CELULAR</text>`);
  y += 50;
  for (const l of lineas) {
    y += tam;
    partes.push(`<text x="${centro}" y="${y}" font-size="${tam}" font-weight="800" ${fuente} fill="#0a0a0a">${escaparXml(l)}</text>`);
    y += tam * 0.1;
  }
  y += 40 + alturas.sub;
  partes.push(`<text x="${centro}" y="${y}" font-size="46" ${fuente} fill="#525252">Mira nuestro catálogo y pide por WhatsApp</text>`);
  y += 70;
  const xQr = (ancho - ladoQr) / 2;
  partes.push(`<rect x="${xQr - 30}" y="${y}" width="${ladoQr + 60}" height="${ladoQr + 60}" rx="36" fill="#fff" stroke="#0a0a0a" stroke-width="6"/>`);
  partes.push(`<g transform="translate(${xQr} ${y + 30}) scale(${ladoQr / qr.lado})" shape-rendering="crispEdges"><path d="${qr.trazo}" fill="#000"/></g>`);
  y += ladoQr + 60 + 90 + alturas.dir * 0.8;
  partes.push(`<text x="${centro}" y="${y}" font-size="${tamDir}" font-weight="600" ${fuente} fill="#0a0a0a">${escaparXml(direccion)}</text>`);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}" viewBox="0 0 ${ancho} ${alto}">
<rect width="${ancho}" height="${alto}" fill="#fff"/>
<rect x="40" y="40" width="${ancho - 80}" height="${alto - 80}" rx="48" fill="none" stroke="#e5e5e5" stroke-width="4"/>
${partes.join("\n")}
<text x="${centro}" y="${alto - 90}" font-size="28" ${fuente} fill="#a3a3a3">Tienda creada con MiTienda</text>
</svg>`;
}
