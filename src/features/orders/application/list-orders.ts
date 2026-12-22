import { canAccessOrders, type StoreRole } from "@/lib/rbac";
import { ORDER_PAGE_SIZE, formatMoney, orderPageOffset, type OrderChannel, type OrderStatus } from "../domain/order";
import type { IOrderQueryRepository, OrderRecord } from "./ports";

export type ListOrdersInput = {
  tiendaId: string;
  rol: StoreRole;
  estado: OrderStatus;
  page: number;
};

export type OrderItemView = {
  descripcion: string;
  cantidad: number;
  precio: string;
};

export type OrderView = {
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
  items: OrderItemView[];
  total: string;
  descuento: string;
  cuponCodigo: string | null;
  fecha: string;
};

export type ListOrdersResult =
  | { ok: true; pedidos: OrderView[]; pendientes: number; hayMas: boolean }
  | { ok: false; status: 403; error: string };

function toOrderView(record: OrderRecord): OrderView {
  return {
    id: record.id,
    numero: record.numero,
    canal: record.canal,
    estado: record.estado,
    metodoPago: record.metodoPago,
    clienteNombre: record.clienteNombre,
    clienteTelefono: record.clienteTelefono,
    entrega: record.entrega,
    direccion: record.direccion,
    nota: record.nota,
    items: record.items.map((item) => ({
      descripcion: item.descripcion,
      cantidad: item.cantidad,
      precio: formatMoney(item.precio),
    })),
    total: formatMoney(record.total),
    descuento: formatMoney(record.descuento),
    cuponCodigo: record.cuponCodigo,
    fecha: record.fecha.toISOString(),
  };
}

export class ListOrdersUseCase {
  constructor(private readonly repo: IOrderQueryRepository) {}

  async execute(input: ListOrdersInput): Promise<ListOrdersResult> {
    if (!canAccessOrders(input.rol)) {
      return { ok: false, status: 403, error: "No tienes permiso para ver pedidos." };
    }
    const [page, pendientes] = await Promise.all([
      this.repo.listOrders({
        tiendaId: input.tiendaId,
        estado: input.estado,
        offset: orderPageOffset(input.page),
        limit: ORDER_PAGE_SIZE,
      }),
      this.repo.countPending(input.tiendaId),
    ]);
    return {
      ok: true,
      pedidos: page.pedidos.map(toOrderView),
      pendientes,
      hayMas: page.hayMas,
    };
  }
}
