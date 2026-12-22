import { miembroApi } from "@/lib/api-app";
import { frenarRafagas } from "@/lib/limites";
import { createPedidoAnularPost } from "@/features/orders/application/app-order-handlers";
import { CancelOrderUseCase } from "@/features/orders/application/cancel-order";
import { rolesForOrders } from "@/features/orders/domain/order";
import { DrizzleOrderTransitionRepositoryImpl } from "@/features/orders/infrastructure/drizzle-order-transition-repository";

const transitionRepository = new DrizzleOrderTransitionRepositoryImpl();

/** POST /api/app/tiendas/[slug]/pedidos/[id]/anular */
export const POST = createPedidoAnularPost({
  miembroApi: (req, slug) => miembroApi(req, slug, rolesForOrders()),
  frenarRafagas,
  cancelOrder: (input) => new CancelOrderUseCase(transitionRepository).execute(input),
});
