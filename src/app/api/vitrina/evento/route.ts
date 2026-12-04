import { z } from "zod";
import { registrarEvento } from "@/lib/analitica";
import { permitirEventoVitrina } from "@/lib/limites";

/**
 * Recibe los eventos de la vitrina (navigator.sendBeacon desde
 * src/components/analitica-vitrina.tsx) y los suma a los contadores del día.
 * Siempre responde 204: un evento descartado no le importa al visitante.
 */

const esquema = z.object({
  t: z.uuid(),
  e: z.enum(["vista", "whatsapp"]),
  p: z.string().max(200).regex(/^[a-z0-9-]+$/).nullish().catch(null),
  n: z.boolean().optional(),
});

// Buscadores, vistas previas de enlaces (WhatsApp, Facebook...) y navegadores automatizados.
const BOTS =
  /bot|crawl|spider|slurp|preview|fetch|headless|lighthouse|pagespeed|facebookexternalhit|whatsapp|telegram|discord|curl|wget|python|axios|node|java\/|go-http|playwright|puppeteer/i;

const listo = () => new Response(null, { status: 204 });

export async function POST(request: Request) {
  const h = request.headers;
  const ua = h.get("user-agent") ?? "";
  // Solo desde la propia página (no desde otros sitios), sin bots y sin el dueño mirando su vitrina:
  // quien tiene sesión iniciada es alguien del panel, no un cliente.
  if (!ua || BOTS.test(ua)) return listo();
  const sitio = h.get("sec-fetch-site");
  if (sitio && sitio !== "same-origin") return listo();
  if (/(^|;\s*)(__Secure-)?better-auth\.session_token=/.test(h.get("cookie") ?? "")) return listo();

  let cuerpo: unknown;
  try {
    cuerpo = JSON.parse(await request.text());
  } catch {
    return listo();
  }
  const r = esquema.safeParse(cuerpo);
  if (!r.success) return listo();

  const ip = h.get("cf-connecting-ip") ?? "sin-ip";
  if (!(await permitirEventoVitrina(`evento:${r.data.t}:${ip}`))) return listo();

  try {
    await registrarEvento({ tiendaId: r.data.t, tipo: r.data.e, productoSlug: r.data.p ?? null, nuevoVisitante: r.data.n === true });
  } catch (e) {
    // Tienda inexistente (falla la llave foránea) o la base no responde: se pierde un evento, nada más.
    console.error("evento vitrina", e);
  }
  return listo();
}
