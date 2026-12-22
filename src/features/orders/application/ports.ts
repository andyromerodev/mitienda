import type { OrderChannel, OrderSaleSnapshot, OrderStatus } from "../domain/order";

export type OrderItemRecord = {
  descripcion: string;
  cantidad: number;
  precio: string;
};

export type OrderRecord = {
  id: string;
  numero: number;
  canal: OrderChannel;
  estado: OrderStatus;
  metodoPago: string | null;
  clienteNombre: string | null;
  clienteTelefono: string | null;
  entrega: string | null;
  direccion: string | null;
  nota: string | null;
  items: OrderItemRecord[];
  total: string;
  descuento: string;
  cuponCodigo: string | null;
  fecha: Date;
};

export type OrderListQuery = {
  tiendaId: string;
  estado: OrderStatus;
  offset: number;
  limit: number;
};

export type OrderListPage = {
  pedidos: OrderRecord[];
  hayMas: boolean;
};

export interface IOrderQueryRepository {
  listOrders(query: OrderListQuery): Promise<OrderListPage>;
  countPending(tiendaId: string): Promise<number>;
}

export type LockedOrder = OrderSaleSnapshot & { id: string };

export type OrderTransaction = {
  /** Locks the sale row for the current transaction. */
  lockOrder(orderId: string): Promise<LockedOrder | null>;
  confirmSale(input: {
    tiendaId: string;
    orderId: string;
    metodoPago: string | null;
    usuarioId: string | null;
  }): Promise<{ numero: number }>;
  cancelSale(input: { tiendaId: string; orderId: string; usuarioId: string | null }): Promise<{ numero: number }>;
};

export interface IOrderTransitionRepository {
  transaction<T>(tiendaId: string, work: (tx: OrderTransaction) => Promise<T>): Promise<T>;
}
