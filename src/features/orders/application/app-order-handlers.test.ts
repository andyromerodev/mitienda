import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { RateLimitError } from "@/lib/errores";
import type { StoreRole } from "@/lib/rbac";
import type { StoreStatus } from "@/features/store-approval/domain/store-approval";
import {
  createPedidoAnularPost,
  createPedidoConfirmarPost,
  createPedidosGet,
  type OrderMemberContext,
} from "./app-order-handlers";
import { CancelOrderUseCase } from "./cancel-order";
import { ConfirmOrderUseCase } from "./confirm-order";
import { ListOrdersUseCase } from "./list-orders";
import type { IOrderQueryRepository, IOrderTransitionRepository, OrderListQuery, OrderRecord, OrderTransaction } from "./ports";

const SLUG = "bodega-sol";
const TIENDA_ID = "tienda-1";
const USER_ID = "user-1";
const ORDER_ID = "11111111-1111-4111-8111-111111111111";
const OTHER_ID = "22222222-2222-4222-8222-222222222222";
const FUTURE = new Date("2027-01-01T00:00:00.000Z");
const PAST = new Date("2026-01-01T00:00:00.000Z");

function orderRecord(overrides: Partial<OrderRecord> = {}): OrderRecord {
  return {
    id: ORDER_ID,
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

function memberContext(options: {
  rol?: StoreRole;
  estado?: StoreStatus;
  planVenceEn?: Date | null;
} = {}): OrderMemberContext {
  return {
    usuario: { id: USER_ID },
    tienda: {
      id: TIENDA_ID,
      estado: options.estado ?? "activa",
      planVenceEn: options.planVenceEn === undefined ? FUTURE : options.planVenceEn,
    },
    rol: options.rol ?? "dueno",
  };
}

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

function setupGet(options: {
  contexto?: OrderMemberContext;
  pedidos?: OrderRecord[];
  hayMas?: boolean;
  pendientes?: number;
} = {}) {
  const listCalls: OrderListQuery[] = [];
  const repo: IOrderQueryRepository = {
    listOrders: async (query) => {
      listCalls.push(query);
      return { pedidos: options.pedidos ?? [orderRecord()], hayMas: options.hayMas ?? false };
    },
    countPending: async () => options.pendientes ?? 2,
  };
  const handler = createPedidosGet({
    miembroApi: async (req, slug) => {
      assert.equal(slug, SLUG);
      return options.contexto ?? memberContext();
    },
    listOrders: (input) => new ListOrdersUseCase(repo).execute(input),
  });
  const request = (query = "") =>
    handler(new Request(`https://example.test/api/app/tiendas/${SLUG}/pedidos${query}`), {
      params: Promise.resolve({ slug: SLUG }),
    });
  return { request, listCalls };
}

function setupConfirm(options: {
  contexto?: OrderMemberContext;
  sales?: FakeSale[];
  rateLimitError?: Error;
} = {}) {
  const fake = makeTransitionRepo(options.sales ?? [pendingSale()]);
  const rateCalls: string[] = [];
  const handler = createPedidoConfirmarPost({
    miembroApi: async (req, slug) => {
      assert.equal(slug, SLUG);
      return options.contexto ?? memberContext();
    },
    frenarRafagas: async (usuarioId) => {
      rateCalls.push(usuarioId);
      if (options.rateLimitError) throw options.rateLimitError;
    },
    confirmOrder: (input) => new ConfirmOrderUseCase(fake.repo).execute(input),
  });
  const post = (orderId: string = ORDER_ID, body: unknown = { metodoPago: "yape" }) =>
    handler(
      new Request(`https://example.test/api/app/tiendas/${SLUG}/pedidos/${orderId}/confirmar`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: typeof body === "string" ? body : JSON.stringify(body),
      }),
      { params: Promise.resolve({ slug: SLUG, id: orderId }) },
    );
  return { post, fake, rateCalls };
}

function setupCancel(options: {
  contexto?: OrderMemberContext;
  sales?: FakeSale[];
  rateLimitError?: Error;
} = {}) {
  const fake = makeTransitionRepo(options.sales ?? [pendingSale()]);
  const rateCalls: string[] = [];
  const handler = createPedidoAnularPost({
    miembroApi: async (req, slug) => {
      assert.equal(slug, SLUG);
      return options.contexto ?? memberContext();
    },
    frenarRafagas: async (usuarioId) => {
      rateCalls.push(usuarioId);
      if (options.rateLimitError) throw options.rateLimitError;
    },
    cancelOrder: (input) => new CancelOrderUseCase(fake.repo).execute(input),
  });
  const post = (orderId: string = ORDER_ID) =>
    handler(
      new Request(`https://example.test/api/app/tiendas/${SLUG}/pedidos/${orderId}/anular`, {
        method: "POST",
      }),
      { params: Promise.resolve({ slug: SLUG, id: orderId }) },
    );
  return { post, fake, rateCalls };
}

describe("orders application: GET /api/app/tiendas/[slug]/pedidos", () => {
  it("returns pedidos, pendientes and hayMas with Spanish fields and two-decimal money", async () => {
    const { request, listCalls } = setupGet({ pendientes: 3, hayMas: true });

    const response = await request();
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.deepEqual(listCalls, [{ tiendaId: TIENDA_ID, estado: "pendiente", offset: 0, limit: 30 }]);
    assert.equal(body.pendientes, 3);
    assert.equal(body.hayMas, true);
    assert.deepEqual(body.pedidos, [
      {
        id: ORDER_ID,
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
      },
    ]);
  });

  it("accepts estado and pag to select page and status", async () => {
    const { request, listCalls } = setupGet({ pedidos: [], pendientes: 0 });

    const response = await request("?estado=pagada&pag=2");
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.deepEqual(listCalls, [{ tiendaId: TIENDA_ID, estado: "pagada", offset: 30, limit: 30 }]);
    assert.deepEqual(body, { pedidos: [], pendientes: 0, hayMas: false });
  });

  it("returns 400 for invalid estado or pag", async () => {
    const { request, listCalls } = setupGet();

    const badEstado = await request("?estado=enviado");
    assert.equal(badEstado.status, 400);
    assert.deepEqual(await badEstado.json(), { error: "Parámetro estado inválido." });

    const badPag = await request("?pag=0");
    assert.equal(badPag.status, 400);
    assert.deepEqual(await badPag.json(), { error: "Parámetro pag inválido." });

    const junkPag = await request("?pag=abc");
    assert.equal(junkPag.status, 400);
    assert.equal(listCalls.length, 0);
  });

  it("returns 403 for warehouse members and 200 for the other roles", async () => {
    for (const rol of ["dueno", "empleado", "cajero", "almacen"] as const) {
      const { request } = setupGet({ contexto: memberContext({ rol }), pedidos: [], pendientes: 0 });
      const response = await request();
      assert.equal(response.status, rol === "almacen" ? 403 : 200, rol);
    }
  });

  it("works with an expired plan (read only)", async () => {
    const { request } = setupGet({ contexto: memberContext({ estado: "vencida", planVenceEn: PAST }) });

    const response = await request();

    assert.equal(response.status, 200);
  });
});

describe("orders application: POST /api/app/tiendas/[slug]/pedidos/[id]/confirmar", () => {
  it("confirms a pending order for allowed roles, once", async () => {
    for (const rol of ["dueno", "empleado", "cajero"] as const) {
      const { post, fake, rateCalls } = setupConfirm({ contexto: memberContext({ rol }) });

      const response = await post();

      assert.equal(response.status, 200, rol);
      assert.deepEqual(await response.json(), { ok: true, numero: 12 });
      assert.deepEqual(rateCalls, [USER_ID]);
      assert.equal(fake.sales.get(ORDER_ID)!.estado, "pagada");
      assert.equal(fake.sales.get(ORDER_ID)!.discounts, 1);
    }
  });

  it("returns 409 on repeat confirmation and discounts stock only once", async () => {
    const { post, fake } = setupConfirm();

    const first = await post();
    const second = await post();

    assert.equal(first.status, 200);
    assert.equal(second.status, 409);
    assert.deepEqual(await second.json(), { error: "Ese pedido ya fue confirmado." });
    assert.equal(fake.confirmCalls.length, 1);
    assert.equal(fake.sales.get(ORDER_ID)!.discounts, 1);
  });

  it("rejects warehouse members with 403", async () => {
    const { post, fake } = setupConfirm({ contexto: memberContext({ rol: "almacen" }) });

    const response = await post();

    assert.equal(response.status, 403);
    assert.equal(fake.confirmCalls.length, 0);
  });

  it("rejects expired plans with 403 and the plan message", async () => {
    const { post, fake } = setupConfirm({
      contexto: memberContext({ estado: "activa", planVenceEn: PAST }),
    });

    const response = await post();

    assert.equal(response.status, 403);
    assert.deepEqual(await response.json(), { error: "Tu plan venció. Renuévalo para confirmar o anular pedidos." });
    assert.equal(fake.confirmCalls.length, 0);
  });

  it("returns 404 for unknown ids and counter sales", async () => {
    const { post, fake } = setupConfirm({
      sales: [pendingSale(), pendingSale({ id: OTHER_ID, canal: "mostrador" })],
    });

    const unknown = await post("33333333-3333-4333-8333-333333333333");
    assert.equal(unknown.status, 404);
    assert.deepEqual(await unknown.json(), { error: "Pedido no encontrado." });

    const counter = await post(OTHER_ID);
    assert.equal(counter.status, 404);
    assert.deepEqual(await counter.json(), { error: "Pedido no encontrado." });
    assert.equal(fake.confirmCalls.length, 0);
  });

  it("returns 409 for a cancelled order", async () => {
    const { post, fake } = setupConfirm({ sales: [pendingSale({ estado: "anulada" })] });

    const response = await post();

    assert.equal(response.status, 409);
    assert.deepEqual(await response.json(), { error: "Ese pedido está anulado." });
    assert.equal(fake.confirmCalls.length, 0);
  });

  it("returns 400 for invalid payment methods and invalid JSON", async () => {
    for (const body of [{ metodoPago: "bitcoin" }, {}, { metodoPago: 123 }, null]) {
      const { post, fake } = setupConfirm();
      const response = await post(ORDER_ID, body);
      assert.equal(response.status, 400, JSON.stringify(body));
      assert.deepEqual(await response.json(), { error: "Elige cómo te pagaron." });
      assert.equal(fake.confirmCalls.length, 0);
    }

    const { post, fake } = setupConfirm();
    const invalidJson = await post(ORDER_ID, "{");
    assert.equal(invalidJson.status, 400);
    assert.deepEqual(await invalidJson.json(), { error: "JSON inválido." });
    assert.equal(fake.confirmCalls.length, 0);
  });

  it("rate limits each user and maps a limiter rejection to 429", async () => {
    const { post, fake } = setupConfirm({ rateLimitError: new RateLimitError("Vas muy rápido. Espera un minuto e inténtalo de nuevo.") });

    const response = await post();

    assert.equal(response.status, 429);
    assert.deepEqual(await response.json(), { error: "Vas muy rápido. Espera un minuto e inténtalo de nuevo." });
    assert.equal(fake.confirmCalls.length, 0);
  });

  it("returns 404 for malformed ids before touching the repository", async () => {
    const { post, fake } = setupConfirm();

    const response = await post("------------------------------------");

    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), { error: "Pedido no encontrado." });
    assert.equal(fake.transactions.length, 0);
  });

  it("lets non-rate-limit limiter errors reach the generic 500 handler", async () => {
    const { post, fake } = setupConfirm({
      rateLimitError: new Error("Vas muy rápido. Espera un minuto e inténtalo de nuevo."),
    });

    const originalError = console.error;
    console.error = () => {};
    try {
      const response = await post();
      assert.equal(response.status, 500);
      assert.deepEqual(await response.json(), { error: "Algo salió mal en el servidor." });
    } finally {
      console.error = originalError;
    }
    assert.equal(fake.confirmCalls.length, 0);
  });
});

describe("orders application: POST /api/app/tiendas/[slug]/pedidos/[id]/anular", () => {
  it("cancels a pending order for allowed roles, once", async () => {
    for (const rol of ["dueno", "empleado", "cajero"] as const) {
      const { post, fake, rateCalls } = setupCancel({ contexto: memberContext({ rol }) });

      const response = await post();

      assert.equal(response.status, 200, rol);
      assert.deepEqual(await response.json(), { ok: true, numero: 12 });
      assert.deepEqual(rateCalls, [USER_ID]);
      assert.equal(fake.sales.get(ORDER_ID)!.estado, "anulada");
    }
  });

  it("returns 409 on repeat cancellation and when already confirmed", async () => {
    const repeat = setupCancel();
    assert.equal((await repeat.post()).status, 200);
    const second = await repeat.post();
    assert.equal(second.status, 409);
    assert.deepEqual(await second.json(), { error: "Ese pedido está anulado." });
    assert.equal(repeat.fake.cancelCalls.length, 1);

    const confirmed = setupCancel({ sales: [pendingSale({ estado: "pagada" })] });
    const response = await confirmed.post();
    assert.equal(response.status, 409);
    assert.deepEqual(await response.json(), { error: "Ese pedido ya fue confirmado." });
    assert.equal(confirmed.fake.cancelCalls.length, 0);
  });

  it("rejects warehouse members and expired plans with 403", async () => {
    const almacem = setupCancel({ contexto: memberContext({ rol: "almacen" }) });
    assert.equal((await almacem.post()).status, 403);
    assert.equal(almacem.fake.cancelCalls.length, 0);

    const expired = setupCancel({ contexto: memberContext({ estado: "activa", planVenceEn: PAST }) });
    const response = await expired.post();
    assert.equal(response.status, 403);
    assert.deepEqual(await response.json(), { error: "Tu plan venció. Renuévalo para confirmar o anular pedidos." });
    assert.equal(expired.fake.cancelCalls.length, 0);
  });

  it("returns 404 for unknown ids and counter sales", async () => {
    const { post, fake } = setupCancel({
      sales: [pendingSale(), pendingSale({ id: OTHER_ID, canal: "mostrador" })],
    });

    const unknown = await post("33333333-3333-4333-8333-333333333333");
    assert.equal(unknown.status, 404);
    assert.deepEqual(await unknown.json(), { error: "Pedido no encontrado." });

    const counter = await post(OTHER_ID);
    assert.equal(counter.status, 404);
    assert.deepEqual(await counter.json(), { error: "Pedido no encontrado." });
    assert.equal(fake.cancelCalls.length, 0);
  });

  it("maps a limiter rejection to 429", async () => {
    const { post, fake } = setupCancel({ rateLimitError: new RateLimitError("Vas muy rápido. Espera un minuto e inténtalo de nuevo.") });

    const response = await post();

    assert.equal(response.status, 429);
    assert.equal(fake.cancelCalls.length, 0);
  });

  it("returns 404 for malformed ids before touching the repository", async () => {
    const { post, fake } = setupCancel();

    const response = await post("------------------------------------");

    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), { error: "Pedido no encontrado." });
    assert.equal(fake.transactions.length, 0);
  });

  it("lets non-rate-limit limiter errors reach the generic 500 handler", async () => {
    const { post, fake } = setupCancel({
      rateLimitError: new Error("Vas muy rápido. Espera un minuto e inténtalo de nuevo."),
    });

    const originalError = console.error;
    console.error = () => {};
    try {
      const response = await post();
      assert.equal(response.status, 500);
      assert.deepEqual(await response.json(), { error: "Algo salió mal en el servidor." });
    } finally {
      console.error = originalError;
    }
    assert.equal(fake.cancelCalls.length, 0);
  });
});
