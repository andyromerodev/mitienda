import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DomainError } from "@/lib/errores";
import type { StoreRole } from "@/lib/rbac";
import { CancelOrderUseCase } from "./cancel-order";
import { ConfirmOrderUseCase } from "./confirm-order";
import type { IOrderTransitionRepository, OrderTransaction } from "./ports";

const ORDER_ID = "11111111-1111-4111-8111-111111111111";

type FakeSale = {
  id: string;
  numero: number;
  canal: "mostrador" | "web" | "whatsapp";
  estado: "pendiente" | "pagada" | "anulada";
  discounts: number;
};

function makeTransitionRepo(initial: FakeSale[]) {
  const sales = new Map(initial.map((sale) => [sale.id, { ...sale }]));
  const transactions: string[] = [];
  const confirmCalls: Array<{ tiendaId: string; orderId: string; metodoPago: string | null; usuarioId: string | null }> = [];
  const cancelCalls: Array<{ tiendaId: string; orderId: string; usuarioId: string | null }> = [];
  let confirmError: Error | null = null;

  const repo: IOrderTransitionRepository = {
    transaction: async (tiendaId, work) => {
      transactions.push(tiendaId);
      const tx: OrderTransaction = {
        lockOrder: async (orderId) => {
          const sale = sales.get(orderId);
          return sale ? { id: sale.id, canal: sale.canal, estado: sale.estado } : null;
        },
        confirmSale: async (input) => {
          confirmCalls.push(input);
          if (confirmError) throw confirmError;
          const sale = sales.get(input.orderId)!;
          if (sale.discounts > 0) throw new Error("stock discounted twice");
          sale.discounts += 1;
          sale.estado = "pagada";
          return { numero: sale.numero };
        },
        cancelSale: async (input) => {
          cancelCalls.push(input);
          const sale = sales.get(input.orderId)!;
          sale.estado = "anulada";
          return { numero: sale.numero };
        },
      };
      return work(tx);
    },
  };

  return {
    repo,
    sales,
    transactions,
    confirmCalls,
    cancelCalls,
    failConfirmWith: (error: Error | null) => {
      confirmError = error;
    },
  };
}

function pendingSale(overrides: Partial<FakeSale> = {}): FakeSale {
  return { id: ORDER_ID, numero: 12, canal: "whatsapp", estado: "pendiente", discounts: 0, ...overrides };
}

const baseAction = {
  tiendaId: "tienda-1",
  orderId: ORDER_ID,
  usuarioId: "user-1",
  planActive: true,
};

describe("ConfirmOrderUseCase", () => {
  for (const rol of ["dueno", "empleado", "cajero"] as const) {
    it(`confirms a pending order with payment method for ${rol}`, async () => {
      const fake = makeTransitionRepo([pendingSale()]);
      const useCase = new ConfirmOrderUseCase(fake.repo);

      const result = await useCase.execute({ ...baseAction, rol, metodoPago: "yape" });

      assert.deepEqual(result, { ok: true, numero: 12 });
      assert.equal(fake.sales.get(ORDER_ID)!.estado, "pagada");
      assert.equal(fake.sales.get(ORDER_ID)!.discounts, 1);
      assert.deepEqual(fake.confirmCalls, [
        { tiendaId: "tienda-1", orderId: ORDER_ID, metodoPago: "yape", usuarioId: "user-1" },
      ]);
    });
  }

  it("accepts web channel orders", async () => {
    const fake = makeTransitionRepo([pendingSale({ canal: "web" })]);
    const useCase = new ConfirmOrderUseCase(fake.repo);

    const result = await useCase.execute({ ...baseAction, rol: "dueno", metodoPago: "efectivo" });

    assert.deepEqual(result, { ok: true, numero: 12 });
  });

  it("rejects warehouse members with 403 and touches nothing", async () => {
    const fake = makeTransitionRepo([pendingSale()]);
    const useCase = new ConfirmOrderUseCase(fake.repo);

    const result = await useCase.execute({ ...baseAction, rol: "almacen" as StoreRole, metodoPago: "yape" });

    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.status, 403);
    assert.equal(fake.transactions.length, 0);
    assert.equal(fake.confirmCalls.length, 0);
    assert.equal(fake.sales.get(ORDER_ID)!.estado, "pendiente");
  });

  it("rejects confirmations with an expired plan with 403", async () => {
    const fake = makeTransitionRepo([pendingSale()]);
    const useCase = new ConfirmOrderUseCase(fake.repo);

    const result = await useCase.execute({ ...baseAction, rol: "dueno", metodoPago: "yape", planActive: false });

    assert.deepEqual(result, {
      ok: false,
      status: 403,
      error: "Tu plan venció. Renuévalo para confirmar o anular pedidos.",
    });
    assert.equal(fake.transactions.length, 0);
    assert.equal(fake.sales.get(ORDER_ID)!.estado, "pendiente");
  });

  it("rejects missing or unknown payment methods with 400 before opening the transaction", async () => {
    for (const metodoPago of [null, "", "bitcoin"]) {
      const fake = makeTransitionRepo([pendingSale()]);
      const useCase = new ConfirmOrderUseCase(fake.repo);

      const result = await useCase.execute({ ...baseAction, rol: "dueno", metodoPago });

      assert.equal(result.ok, false, String(metodoPago));
      if (!result.ok) assert.equal(result.status, 400);
      assert.equal(fake.transactions.length, 0);
    }
  });

  it("returns 404 for an unknown id or an invalid id", async () => {
    const fake = makeTransitionRepo([pendingSale()]);
    const useCase = new ConfirmOrderUseCase(fake.repo);

    const unknown = await useCase.execute({
      ...baseAction,
      rol: "dueno",
      orderId: "22222222-2222-4222-8222-222222222222",
      metodoPago: "yape",
    });
    assert.deepEqual(unknown, { ok: false, status: 404, error: "Pedido no encontrado." });

    const invalid = await useCase.execute({ ...baseAction, rol: "dueno", orderId: "nope", metodoPago: "yape" });
    assert.deepEqual(invalid, { ok: false, status: 404, error: "Pedido no encontrado." });
    assert.equal(fake.transactions.length, 1);
    assert.equal(fake.confirmCalls.length, 0);
  });

  it("returns 404 for a counter sale and changes nothing", async () => {
    const fake = makeTransitionRepo([pendingSale({ canal: "mostrador" })]);
    const useCase = new ConfirmOrderUseCase(fake.repo);

    const result = await useCase.execute({ ...baseAction, rol: "dueno", metodoPago: "yape" });

    assert.deepEqual(result, { ok: false, status: 404, error: "Pedido no encontrado." });
    assert.equal(fake.confirmCalls.length, 0);
    assert.equal(fake.sales.get(ORDER_ID)!.estado, "pendiente");
  });

  it("returns 409 on repeat confirmation and discounts stock only once", async () => {
    const fake = makeTransitionRepo([pendingSale()]);
    const useCase = new ConfirmOrderUseCase(fake.repo);

    const first = await useCase.execute({ ...baseAction, rol: "dueno", metodoPago: "yape" });
    const second = await useCase.execute({ ...baseAction, rol: "dueno", metodoPago: "yape" });

    assert.deepEqual(first, { ok: true, numero: 12 });
    assert.deepEqual(second, { ok: false, status: 409, error: "Ese pedido ya fue confirmado." });
    assert.equal(fake.confirmCalls.length, 1);
    assert.equal(fake.sales.get(ORDER_ID)!.discounts, 1);
  });

  it("returns 409 for an already cancelled order", async () => {
    const fake = makeTransitionRepo([pendingSale({ estado: "anulada" })]);
    const useCase = new ConfirmOrderUseCase(fake.repo);

    const result = await useCase.execute({ ...baseAction, rol: "dueno", metodoPago: "yape" });

    assert.deepEqual(result, { ok: false, status: 409, error: "Ese pedido está anulado." });
    assert.equal(fake.confirmCalls.length, 0);
    assert.equal(fake.sales.get(ORDER_ID)!.estado, "anulada");
  });

  it("surfaces stock domain errors as 409 without changing the order", async () => {
    const fake = makeTransitionRepo([pendingSale()]);
    fake.failConfirmWith(new DomainError("No hay suficiente stock. Polo (Rojo): hay 0."));
    const useCase = new ConfirmOrderUseCase(fake.repo);

    const result = await useCase.execute({ ...baseAction, rol: "dueno", metodoPago: "yape" });

    assert.deepEqual(result, { ok: false, status: 409, error: "No hay suficiente stock. Polo (Rojo): hay 0." });
    assert.equal(fake.sales.get(ORDER_ID)!.estado, "pendiente");
  });
});

describe("CancelOrderUseCase", () => {
  for (const rol of ["dueno", "empleado", "cajero"] as const) {
    it(`cancels a pending order for ${rol}`, async () => {
      const fake = makeTransitionRepo([pendingSale()]);
      const useCase = new CancelOrderUseCase(fake.repo);

      const result = await useCase.execute({ ...baseAction, rol });

      assert.deepEqual(result, { ok: true, numero: 12 });
      assert.equal(fake.sales.get(ORDER_ID)!.estado, "anulada");
      assert.deepEqual(fake.cancelCalls, [{ tiendaId: "tienda-1", orderId: ORDER_ID, usuarioId: "user-1" }]);
    });
  }

  it("rejects warehouse members with 403 and touches nothing", async () => {
    const fake = makeTransitionRepo([pendingSale()]);
    const useCase = new CancelOrderUseCase(fake.repo);

    const result = await useCase.execute({ ...baseAction, rol: "almacen" });

    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.status, 403);
    assert.equal(fake.transactions.length, 0);
    assert.equal(fake.cancelCalls.length, 0);
  });

  it("rejects cancellations with an expired plan with 403", async () => {
    const fake = makeTransitionRepo([pendingSale()]);
    const useCase = new CancelOrderUseCase(fake.repo);

    const result = await useCase.execute({ ...baseAction, rol: "dueno", planActive: false });

    assert.deepEqual(result, {
      ok: false,
      status: 403,
      error: "Tu plan venció. Renuévalo para confirmar o anular pedidos.",
    });
    assert.equal(fake.transactions.length, 0);
  });

  it("returns 404 for an unknown id, invalid id or counter sale", async () => {
    const fake = makeTransitionRepo([pendingSale({ id: "22222222-2222-4222-8222-222222222222", canal: "mostrador" })]);
    const useCase = new CancelOrderUseCase(fake.repo);

    const unknown = await useCase.execute({ ...baseAction, rol: "dueno" });
    assert.deepEqual(unknown, { ok: false, status: 404, error: "Pedido no encontrado." });

    const counter = await useCase.execute({
      ...baseAction,
      rol: "dueno",
      orderId: "22222222-2222-4222-8222-222222222222",
    });
    assert.deepEqual(counter, { ok: false, status: 404, error: "Pedido no encontrado." });

    const invalid = await useCase.execute({ ...baseAction, rol: "dueno", orderId: "nope" });
    assert.deepEqual(invalid, { ok: false, status: 404, error: "Pedido no encontrado." });

    assert.equal(fake.cancelCalls.length, 0);
    assert.equal(fake.sales.get("22222222-2222-4222-8222-222222222222")!.estado, "pendiente");
  });

  it("returns 409 when cancelling a confirmed order", async () => {
    const fake = makeTransitionRepo([pendingSale({ estado: "pagada" })]);
    const useCase = new CancelOrderUseCase(fake.repo);

    const result = await useCase.execute({ ...baseAction, rol: "dueno" });

    assert.deepEqual(result, { ok: false, status: 409, error: "Ese pedido ya fue confirmado." });
    assert.equal(fake.cancelCalls.length, 0);
    assert.equal(fake.sales.get(ORDER_ID)!.estado, "pagada");
  });

  it("returns 409 on repeat cancellation and cancels only once", async () => {
    const fake = makeTransitionRepo([pendingSale()]);
    const useCase = new CancelOrderUseCase(fake.repo);

    const first = await useCase.execute({ ...baseAction, rol: "dueno" });
    const second = await useCase.execute({ ...baseAction, rol: "dueno" });

    assert.deepEqual(first, { ok: true, numero: 12 });
    assert.deepEqual(second, { ok: false, status: 409, error: "Ese pedido está anulado." });
    assert.equal(fake.cancelCalls.length, 1);
  });

  it("does not allow confirming a cancelled order", async () => {
    const fake = makeTransitionRepo([pendingSale({ estado: "anulada" })]);
    const useCase = new ConfirmOrderUseCase(fake.repo);

    const result = await useCase.execute({ ...baseAction, rol: "dueno", metodoPago: "efectivo" });

    assert.deepEqual(result, { ok: false, status: 409, error: "Ese pedido está anulado." });
    assert.equal(fake.confirmCalls.length, 0);
  });
});
