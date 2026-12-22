import { ErrorApi, json, ruta } from "@/lib/api-app-response";
import type { StoreRole } from "@/lib/rbac";
import { suscripcionVigente } from "@/lib/suscripcion";
import type { StoreStatus } from "@/features/store-approval/domain/store-approval";
import { parseOrderListParams } from "../domain/order";
import type { CancelOrderInput } from "./cancel-order";
import type { ConfirmOrderInput } from "./confirm-order";
import type { ListOrdersInput, ListOrdersResult } from "./list-orders";
import type { OrderActionResult } from "./order-transition";

export type OrderMemberContext = {
  usuario: { id: string };
  tienda: { id: string; estado: StoreStatus; planVenceEn: Date | null };
  rol: StoreRole;
};

export type PedidosGetDeps = {
  miembroApi: (req: Request, slug: string) => Promise<OrderMemberContext>;
  listOrders: (input: ListOrdersInput) => Promise<ListOrdersResult>;
};

/** GET /api/app/tiendas/[slug]/pedidos?estado=&pag= → online orders page and pending count. */
export function createPedidosGet(deps: PedidosGetDeps) {
  return ruta(
    async (req: Request, { params }: { params: Promise<{ slug: string }> }) => {
      const { slug } = await params;
      const contexto = await deps.miembroApi(req, slug);
      const query = parseOrderListParams(new URL(req.url).searchParams);
      if (!query.ok) throw new ErrorApi(400, query.error);
      const result = await deps.listOrders({
        tiendaId: contexto.tienda.id,
        rol: contexto.rol,
        estado: query.estado,
        page: query.page,
      });
      if (!result.ok) throw new ErrorApi(result.status, result.error);
      return json({
        pedidos: result.pedidos,
        pendientes: result.pendientes,
        hayMas: result.hayMas,
      });
    },
  );
}

async function checkRateLimit(frenarRafagas: (usuarioId: string) => Promise<void>, usuarioId: string) {
  try {
    await frenarRafagas(usuarioId);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Vas muy rápido. Espera un minuto e inténtalo de nuevo.";
    throw new ErrorApi(429, message);
  }
}

function readPaymentMethod(body: unknown): string | null {
  if (typeof body !== "object" || body === null) return null;
  const value = (body as { metodoPago?: unknown }).metodoPago;
  return typeof value === "string" ? value : null;
}

export type PedidoConfirmarDeps = {
  miembroApi: (req: Request, slug: string) => Promise<OrderMemberContext>;
  frenarRafagas: (usuarioId: string) => Promise<void>;
  confirmOrder: (input: ConfirmOrderInput) => Promise<OrderActionResult>;
};

/** POST /api/app/tiendas/[slug]/pedidos/[id]/confirmar { metodoPago } */
export function createPedidoConfirmarPost(deps: PedidoConfirmarDeps) {
  return ruta(
    async (req: Request, { params }: { params: Promise<{ slug: string; id: string }> }) => {
      const { slug, id } = await params;
      const contexto = await deps.miembroApi(req, slug);
      let body: unknown;
      try {
        body = await req.json();
      } catch {
        throw new ErrorApi(400, "JSON inválido.");
      }
      await checkRateLimit(deps.frenarRafagas, contexto.usuario.id);
      const result = await deps.confirmOrder({
        tiendaId: contexto.tienda.id,
        rol: contexto.rol,
        orderId: id,
        metodoPago: readPaymentMethod(body),
        usuarioId: contexto.usuario.id,
        planActive: suscripcionVigente(contexto.tienda),
      });
      if (!result.ok) throw new ErrorApi(result.status, result.error);
      return json({ ok: true, numero: result.numero });
    },
  );
}

export type PedidoAnularDeps = {
  miembroApi: (req: Request, slug: string) => Promise<OrderMemberContext>;
  frenarRafagas: (usuarioId: string) => Promise<void>;
  cancelOrder: (input: CancelOrderInput) => Promise<OrderActionResult>;
};

/** POST /api/app/tiendas/[slug]/pedidos/[id]/anular */
export function createPedidoAnularPost(deps: PedidoAnularDeps) {
  return ruta(
    async (req: Request, { params }: { params: Promise<{ slug: string; id: string }> }) => {
      const { slug, id } = await params;
      const contexto = await deps.miembroApi(req, slug);
      await checkRateLimit(deps.frenarRafagas, contexto.usuario.id);
      const result = await deps.cancelOrder({
        tiendaId: contexto.tienda.id,
        rol: contexto.rol,
        orderId: id,
        usuarioId: contexto.usuario.id,
        planActive: suscripcionVigente(contexto.tienda),
      });
      if (!result.ok) throw new ErrorApi(result.status, result.error);
      return json({ ok: true, numero: result.numero });
    },
  );
}
