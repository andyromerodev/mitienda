// Una sola ruta para toda la API de la app móvil: con un route handler por endpoint,
// cada uno copiaba Better Auth + Drizzle en su propio chunk y el Worker pasaba de 3 MiB.
// Para agregar un endpoint: crea su archivo en src/lib/api-app-rutas/ y súmalo a RUTAS.
import * as r0 from "@/lib/api-app-rutas/tiendas__slug__productos__id__imagenes__imagenId";
import * as r1 from "@/lib/api-app-rutas/tiendas__slug__productos__id__variantes__varianteId";
import * as r2 from "@/lib/api-app-rutas/tiendas__slug__productos__id__imagenes";
import * as r3 from "@/lib/api-app-rutas/tiendas__slug__productos__id__variantes";
import * as r4 from "@/lib/api-app-rutas/tiendas__slug__variantes__id__movimientos";
import * as r5 from "@/lib/api-app-rutas/tiendas__slug__productos__id";
import * as r6 from "@/lib/api-app-rutas/tiendas__slug__suscripcion__pagos";
import * as r7 from "@/lib/api-app-rutas/tiendas__slug__categorias";
import * as r8 from "@/lib/api-app-rutas/tiendas__slug__inventario";
import * as r9 from "@/lib/api-app-rutas/tiendas__slug__productos";
import * as r10 from "@/lib/api-app-rutas/tiendas__slug__resumen";
import * as r11 from "@/lib/api-app-rutas/tiendas__slug__suscripcion";
import * as r12 from "@/lib/api-app-rutas/tiendas";
import * as r13 from "@/lib/api-app-rutas/tiendas__slug__catalogo";
import * as r14 from "@/lib/api-app-rutas/tiendas__slug__sync";
import * as r15 from "@/lib/api-app-rutas/clasificados";
import * as r16 from "@/lib/api-app-rutas/favoritos__productoId";
import * as r17 from "@/lib/api-app-rutas/carrito__productoId";
import * as r18 from "@/lib/api-app-rutas/favoritos";
import * as r19 from "@/lib/api-app-rutas/carrito";
import * as r20 from "@/lib/api-app-rutas/sincronizar";
import * as r21 from "@/lib/api-app-rutas/cuenta__registro";
import * as r22 from "@/lib/api-app-rutas/cuenta__ingresar";
import * as r23 from "@/lib/api-app-rutas/cuenta__salir";
import * as r24 from "@/lib/api-app-rutas/cuenta__restablecer";
import * as r25 from "@/lib/api-app-rutas/cuenta__eliminar";
import * as r26 from "@/lib/api-app-rutas/tiendas__slug__pedidos";
import * as r27 from "@/lib/api-app-rutas/tiendas__slug__pedidos__id__confirmar";
import * as r28 from "@/lib/api-app-rutas/tiendas__slug__pedidos__id__anular";
import * as r29 from "@/lib/api-app-rutas/tiendas__slug__reportes";

type Handler = (req: Request, ctx: { params: Promise<Record<string, string>> }) => Promise<Response>;
type Modulo = Partial<Record<"GET" | "POST" | "PATCH" | "DELETE", Handler>>;

const RUTAS: { patron: string[]; mod: Modulo }[] = [
  { patron: ["tiendas", "[slug]", "productos", "[id]", "imagenes", "[imagenId]"], mod: r0 as Modulo },
  { patron: ["tiendas", "[slug]", "productos", "[id]", "variantes", "[varianteId]"], mod: r1 as Modulo },
  { patron: ["tiendas", "[slug]", "productos", "[id]", "imagenes"], mod: r2 as Modulo },
  { patron: ["tiendas", "[slug]", "productos", "[id]", "variantes"], mod: r3 as Modulo },
  { patron: ["tiendas", "[slug]", "variantes", "[id]", "movimientos"], mod: r4 as Modulo },
  { patron: ["tiendas", "[slug]", "productos", "[id]"], mod: r5 as Modulo },
  { patron: ["tiendas", "[slug]", "suscripcion", "pagos"], mod: r6 as Modulo },
  { patron: ["tiendas", "[slug]", "categorias"], mod: r7 as Modulo },
  { patron: ["tiendas", "[slug]", "inventario"], mod: r8 as Modulo },
  { patron: ["tiendas", "[slug]", "productos"], mod: r9 as Modulo },
  { patron: ["tiendas", "[slug]", "resumen"], mod: r10 as Modulo },
  { patron: ["tiendas", "[slug]", "reportes"], mod: r29 as Modulo },
  { patron: ["tiendas", "[slug]", "catalogo"], mod: r13 as Modulo },
  { patron: ["tiendas", "[slug]", "pedidos", "[id]", "confirmar"], mod: r27 as Modulo },
  { patron: ["tiendas", "[slug]", "pedidos", "[id]", "anular"], mod: r28 as Modulo },
  { patron: ["tiendas", "[slug]", "pedidos"], mod: r26 as Modulo },
  { patron: ["tiendas", "[slug]", "sync"], mod: r14 as Modulo },
  { patron: ["tiendas", "[slug]", "suscripcion"], mod: r11 as Modulo },
  { patron: ["tiendas"], mod: r12 as Modulo },
  { patron: ["clasificados"], mod: r15 as Modulo },
  { patron: ["favoritos", "[productoId]"], mod: r16 as Modulo },
  { patron: ["carrito", "[productoId]"], mod: r17 as Modulo },
  { patron: ["favoritos"], mod: r18 as Modulo },
  { patron: ["carrito"], mod: r19 as Modulo },
  { patron: ["sincronizar"], mod: r20 as Modulo },
  { patron: ["cuenta", "registro"], mod: r21 as Modulo },
  { patron: ["cuenta", "ingresar"], mod: r22 as Modulo },
  { patron: ["cuenta", "salir"], mod: r23 as Modulo },
  { patron: ["cuenta", "restablecer"], mod: r24 as Modulo },
  { patron: ["cuenta", "eliminar"], mod: r25 as Modulo },
];

function resolver(segmentos: string[]) {
  for (const r of RUTAS) {
    if (r.patron.length !== segmentos.length) continue;
    const params: Record<string, string> = {};
    const ok = r.patron.every((p, i) => {
      const m = /^\[(.+)\]$/.exec(p);
      if (m) {
        params[m[1]] = segmentos[i];
        return true;
      }
      return p === segmentos[i];
    });
    if (ok) return { mod: r.mod, params };
  }
  return null;
}

function despachar(metodo: keyof Modulo) {
  return async (req: Request, { params }: { params: Promise<{ ruta: string[] }> }) => {
    const { ruta } = await params;
    const hallada = resolver(ruta);
    if (!hallada) return Response.json({ error: "No encontrado" }, { status: 404 });
    const h = hallada.mod[metodo];
    if (!h) return Response.json({ error: "Método no permitido" }, { status: 405 });
    return h(req, { params: Promise.resolve(hallada.params) });
  };
}

export const GET = despachar("GET");
export const POST = despachar("POST");
export const PATCH = despachar("PATCH");
export const DELETE = despachar("DELETE");
