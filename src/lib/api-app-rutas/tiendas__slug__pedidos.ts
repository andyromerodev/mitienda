import { miembroApi } from "@/lib/api-app";
import { createPedidosGet } from "@/features/orders/application/app-order-handlers";
import { ListOrdersUseCase } from "@/features/orders/application/list-orders";
import { rolesForOrders } from "@/features/orders/domain/order";
import { DrizzleOrderQueryRepositoryImpl } from "@/features/orders/infrastructure/drizzle-order-query-repository";

const queryRepository = new DrizzleOrderQueryRepositoryImpl();

/** GET /api/app/tiendas/[slug]/pedidos?estado=&pag= → online orders page and pending count. */
export const GET = createPedidosGet({
  miembroApi: (req, slug) => miembroApi(req, slug, rolesForOrders()),
  listOrders: (input) => new ListOrdersUseCase(queryRepository).execute(input),
});
