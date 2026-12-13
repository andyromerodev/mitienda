import "server-only";
import { AwsClient } from "aws4fetch";

/**
 * Neon Object Storage habla el API de S3. Usamos aws4fetch (firma SigV4 sobre
 * fetch) porque es liviano y funciona igual en Node y en Cloudflare Workers.
 */
function cliente() {
  const accessKeyId = process.env.S3_ACCESS_KEY_ID ?? process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY ?? process.env.AWS_SECRET_ACCESS_KEY;
  if (!accessKeyId || !secretAccessKey) throw new Error("Faltan S3_ACCESS_KEY_ID / S3_SECRET_ACCESS_KEY");
  return new AwsClient({
    accessKeyId,
    secretAccessKey,
    service: "s3",
    region: process.env.S3_REGION ?? process.env.AWS_REGION ?? "us-east-1",
  });
}

function endpoint(): string {
  const e = process.env.S3_ENDPOINT ?? process.env.AWS_ENDPOINT_URL_S3;
  if (!e) throw new Error("Falta S3_ENDPOINT");
  return e.replace(/\/$/, "");
}

function urlObjeto(bucket: string, clave: string) {
  // Neon usa direccionamiento por ruta (force_path_style).
  return `${endpoint()}/${bucket}/${clave.split("/").map(encodeURIComponent).join("/")}`;
}

export const BUCKET_PRODUCTOS = () => process.env.S3_BUCKET_PRODUCTOS ?? "productos";
export const BUCKET_COMPROBANTES = () => process.env.S3_BUCKET_COMPROBANTES ?? "comprobantes";

export const TIPOS_IMAGEN: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};
export const MAX_IMAGEN_BYTES = 5 * 1024 * 1024;

export async function subirObjeto(bucket: string, clave: string, archivo: File | Blob, cacheControl?: string) {
  const res = await cliente().fetch(urlObjeto(bucket, clave), {
    method: "PUT",
    body: await archivo.arrayBuffer(),
    headers: {
      "Content-Type": archivo.type || "application/octet-stream",
      ...(cacheControl ? { "Cache-Control": cacheControl } : {}),
    },
  });
  if (!res.ok) throw new Error(`No se pudo subir el archivo (${res.status}): ${await res.text()}`);
  return { clave, url: urlObjeto(bucket, clave) };
}

export async function borrarObjeto(bucket: string, clave: string) {
  const res = await cliente().fetch(urlObjeto(bucket, clave), { method: "DELETE" });
  if (!res.ok && res.status !== 404) throw new Error(`No se pudo borrar el archivo (${res.status})`);
}

/** URL firmada temporal para leer objetos de un bucket privado (p. ej. comprobantes). */
export async function urlFirmada(bucket: string, clave: string, segundos = 600): Promise<string> {
  const url = new URL(urlObjeto(bucket, clave));
  url.searchParams.set("X-Amz-Expires", String(segundos));
  const firmado = await cliente().sign(url.toString(), { method: "GET", aws: { signQuery: true } });
  return firmado.url;
}

/** Valida un archivo de imagen y devuelve su extensión. */
export function validarImagen(archivo: File): string {
  const ext = TIPOS_IMAGEN[archivo.type];
  if (!ext) throw new Error("Formato no permitido. Usa JPG, PNG, WEBP o AVIF.");
  if (archivo.size > MAX_IMAGEN_BYTES) throw new Error("La imagen supera 5 MB.");
  return ext;
}
