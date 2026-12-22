import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { StoreRole } from "@/lib/rbac";
import { ListOrdersUseCase } from "./list-orders";
import type { IOrderQueryRepository, OrderListQuery, OrderRecord } from "./ports";

function orderRecord(overrides: Partial<OrderRecord> = {}): OrderRecord {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    numero: 12,
    canal: "whatsapp",
    estado: "pendiente",
    metodoPago: null,
    clienteNombre: "Ana",
    clienteTelefono: "51999888777",
    entrega: "delivery",
    direccion: "Av. Siempre Viva 123",
    nota: "Sin azúcar",
    items: [{ descripcion: "Polo (Rojo)", cantidad: 2, precio: "29.9" }],
    total: "59.8",
    descuento: "0",
    cuponCodigo: null,
    fecha: new Date("2026-12-22T15:30:00.000Z"),
    ...overrides,
  };
}

function makeRepo(options: { pedidos?: OrderRecord[]; hayMas?: boolean; pendientes?: number } = {}) {
  const listCalls: OrderListQuery[] = [];
  const countCalls: string[] = [];
  const repo: IOrderQueryRepository = {
    listOrders: async (query) => {
      listCalls.push(query);
      return { pedidos: options.pedidos ?? [orderRecord()], hayMas: options.hayMas ?? false };
    },
    countPending: async (tiendaId) => {
      countCalls.push(tiendaId);
      return options.pendientes ?? 3;
    },
  };
  return { repo, listCalls, countCalls };
}

describe("ListOrdersUseCase", () => {
  for (const rol of ["dueno", "empleado", "cajero"] as const) {
    it(`lists orders for ${rol}`, async () => {
      const { repo, listCalls, countCalls } = makeRepo();
      const useCase = new ListOrdersUseCase(repo);

      const result = await useCase.execute({ tiendaId: "tienda-1", rol, estado: "pendiente", page: 1 });

      assert.equal(result.ok, true);
      assert.equal(listCalls.length, 1);
      assert.deepEqual(countCalls, ["tienda-1"]);
    });
  }

  it("rejects warehouse members with 403 and does not query the repository", async () => {
    const { repo, listCalls, countCalls } = makeRepo();
    const useCase = new ListOrdersUseCase(repo);

    const result = await useCase.execute({ tiendaId: "tienda-1", rol: "almacen", estado: "pendiente", page: 1 });

    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.status, 403);
    assert.equal(listCalls.length, 0);
    assert.equal(countCalls.length, 0);
  });

  it("asks for 30 orders per page with the right offset and estado", async () => {
    const { repo, listCalls } = makeRepo();
    const useCase = new ListOrdersUseCase(repo);

    await useCase.execute({ tiendaId: "tienda-1", rol: "dueno", estado: "pagada", page: 1 });
    await useCase.execute({ tiendaId: "tienda-1", rol: "dueno", estado: "anulada", page: 3 });

    assert.deepEqual(listCalls, [
      { tiendaId: "tienda-1", estado: "pagada", offset: 0, limit: 30 },
      { tiendaId: "tienda-1", estado: "anulada", offset: 60, limit: 30 },
    ]);
  });

  it("serializes Spanish fields, two-decimal money strings and ISO dates", async () => {
    const { repo } = makeRepo({ pendientes: 4, hayMas: true });
    const useCase = new ListOrdersUseCase(repo);

    const result = await useCase.execute({ tiendaId: "tienda-1", rol: "dueno", estado: "pendiente", page: 1 });

    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.pendientes, 4);
    assert.equal(result.hayMas, true);
    assert.deepEqual(result.pedidos[0], {
      id: "11111111-1111-4111-8111-111111111111",
      numero: 12,
      canal: "whatsapp",
      estado: "pendiente",
      metodoPago: null,
      clienteNombre: "Ana",
      clienteTelefono: "51999888777",
      entrega: "delivery",
      direccion: "Av. Siempre Viva 123",
      nota: "Sin azúcar",
      items: [{ descripcion: "Polo (Rojo)", cantidad: 2, precio: "29.90" }],
      total: "59.80",
      descuento: "0.00",
      cuponCodigo: null,
      fecha: "2026-12-22T15:30:00.000Z",
    });
  });

  it("keeps web orders, discounts and coupon codes", async () => {
    const { repo } = makeRepo({
      pedidos: [
        orderRecord({
          canal: "web",
          estado: "pagada",
          metodoPago: "yape",
          descuento: "5.5",
          cuponCodigo: "BIENVENIDO",
        }),
      ],
    });
    const useCase = new ListOrdersUseCase(repo);

    const result = await useCase.execute({ tiendaId: "tienda-1", rol: "empleado" as StoreRole, estado: "pagada", page: 1 });

    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.pedidos[0].canal, "web");
    assert.equal(result.pedidos[0].estado, "pagada");
    assert.equal(result.pedidos[0].metodoPago, "yape");
    assert.equal(result.pedidos[0].descuento, "5.50");
    assert.equal(result.pedidos[0].cuponCodigo, "BIENVENIDO");
  });
});
