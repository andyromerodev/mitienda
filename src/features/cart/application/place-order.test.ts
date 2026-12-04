import assert from "node:assert/strict";
import { test } from "node:test";
import { placeOrder, type OrderDraft, type OrderPorts, type VariantRecord } from "./place-order";

const variant: VariantRecord = { id: "a", name: "M", price: "10.00", offerPrice: null, offerUntil: null, product: "Polo", stock: 3 };
const draft: OrderDraft = {
  customer: { name: "Ana", phone: "", fulfillment: "recojo", address: "ignored", note: "" },
  lines: [{ variantId: "a", quantity: 1 }, { variantId: "a", quantity: 1 }],
};

function fakes(overrides: { variants?: VariantRecord[]; allowed?: boolean; open?: boolean; repeated?: boolean; couponError?: string } = {}) {
  const sales: unknown[] = [];
  const coupons: unknown[] = [];
  const ports: OrderPorts = {
    findOpenShop: async () => (overrides.open === false ? null : { id: "shop", currency: "PEN" }),
    allowOrder: async () => overrides.allowed ?? true,
    transaction: (_shopId, work) =>
      work({
        findVariants: async () => overrides.variants ?? [variant],
        createSale: async (sale) => {
          sales.push(sale);
          return { id: "s1", number: 7, total: "20.00", repeated: overrides.repeated };
        },
        redeemCoupon: async (input) => {
          coupons.push(input);
          return overrides.couponError ? { ok: false, error: overrides.couponError } : { ok: true, code: "TEN", discount: 2 };
        },
      }),
  };
  return { ports, sales, coupons };
}

test("merges repeated lines and saves a pickup order without address", async () => {
  const { ports, sales, coupons } = fakes();
  const result = await placeOrder(ports, "shop", "ip", draft);
  assert.deepEqual(result, { ok: true, number: 7, items: [{ description: "Polo (M)", quantity: 2, price: "10.00" }], total: 20, coupon: null });
  assert.deepEqual(sales, [{ shopId: "shop", customerName: "Ana", phone: null, fulfillment: "recojo", address: null, note: null, items: [{ variantId: "a", quantity: 2 }] }]);
  assert.equal(coupons.length, 0);
});

test("redeems a coupon over the saved subtotal", async () => {
  const { ports, coupons } = fakes();
  const result = await placeOrder(ports, "shop", "ip", { ...draft, coupon: "ten" });
  assert.deepEqual(result.ok && [result.total, result.coupon], [18, { code: "TEN", discount: 2, subtotal: 20 }]);
  assert.deepEqual(coupons, [{ saleId: "s1", code: "ten", subtotal: 20, currency: "PEN" }]);
});

test("skips the coupon on a repeated sale", async () => {
  const { ports, coupons } = fakes({ repeated: true });
  await placeOrder(ports, "shop", "ip", { ...draft, coupon: "ten" });
  assert.equal(coupons.length, 0);
});

test("asks the buyer to fix stock, missing products and coupons", async () => {
  const cases = [
    [{ variants: [] }, "Un producto de tu pedido ya no está disponible. Quítalo e inténtalo de nuevo."],
    [{ variants: [{ ...variant, stock: 0 }] }, "Polo (M) está agotado. Quítalo de tu pedido."],
    [{ variants: [{ ...variant, stock: 1 }] }, "Solo quedan 1 de Polo (M)."],
    [{ couponError: "Ese cupón ya venció." }, "Ese cupón ya venció. Quítalo para enviar tu pedido."],
  ] as const;
  for (const [overrides, error] of cases) {
    const { ports } = fakes(overrides as Parameters<typeof fakes>[0]);
    assert.deepEqual(await placeOrder(ports, "shop", "ip", { ...draft, coupon: "ten" }), { ok: false, error, fixable: true });
  }
});

test("rejects closed shops and too many orders without asking for changes", async () => {
  assert.deepEqual(await placeOrder(fakes({ open: false }).ports, "shop", "ip", draft), {
    ok: false,
    error: "Esta tienda no está recibiendo pedidos.",
    fixable: false,
  });
  assert.deepEqual(await placeOrder(fakes({ allowed: false }).ports, "shop", "ip", draft), {
    ok: false,
    error: "Enviaste varios pedidos seguidos. Espera un minuto.",
    fixable: false,
  });
});
