import { miembroApi } from "@/lib/api-app";
import { frenarRafagas } from "@/lib/limites";
import { createPedidoConfirmarPost } from "@/features/orders/application/app-order-handlers";
import { ConfirmOrderUseCase } from "@/features/orders/application/confirm-order";
import { rolesForOrders } from "@/features/orders/domain/order";
import { DrizzleOrderTransitionRepositoryImpl } from "@/features/orders/infrastructure/drizzle-order-transition-repository";

const transitionRepository = new DrizzleOrderTransitionRepositoryImpl();

/** POST /api/app/tiendas/[slug]/pedidos/[id]/confirmar { metodoPago } */
export const POST = createPedidoConfirmarPost({
  miembroApi: (req, slug) => miembroApi(req, slug, rolesForOrders()),
  frenarRafagas,
  confirmOrder: (input) => new ConfirmOrderUseCase(transitionRepository).execute(input),
});
