import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { METODOS_PAGO } from "@/lib/metodos-pago";
import {
  ORDER_PAGE_SIZE,
  checkPendingOrder,
  formatMoney,
  isOnlineOrderChannel,
  isOrderId,
  isPaymentMethod,
  orderPageOffset,
  parseOrderListParams,
  rolesForOrders,
} from "./order";

describe("orders domain: online channels and roles", () => {
  it("treats only web and whatsapp sales as online orders", () => {
    assert.equal(isOnlineOrderChannel("web"), true);
    assert.equal(isOnlineOrderChannel("whatsapp"), true);
    assert.equal(isOnlineOrderChannel("mostrador"), false);
    assert.equal(isOnlineOrderChannel("otro"), false);
  });

  it("allows owners, employees and cashiers to manage orders", () => {
    assert.deepEqual(rolesForOrders(), ["dueno", "empleado", "cajero"]);
  });
});

describe("orders domain: list query parsing", () => {
  it("defaults to pending orders on page 1", () => {
    const parsed = parseOrderListParams(new URLSearchParams());
    assert.deepEqual(parsed, { ok: true, estado: "pendiente", page: 1 });
  });

  it("accepts every valid estado and a positive page", () => {
    for (const estado of ["pendiente", "pagada", "anulada"] as const) {
      assert.deepEqual(parseOrderListParams(new URLSearchParams(`estado=${estado}&pag=4`)), {
        ok: true,
        estado,
        page: 4,
      });
    }
  });

  it("rejects invalid estado values", () => {
    for (const estado of ["", "enviado", "PENDIENTE", "pendiente "]) {
      const parsed = parseOrderListParams(new URLSearchParams({ estado }));
      assert.equal(parsed.ok, false, JSON.stringify(estado));
      if (!parsed.ok) assert.equal(parsed.error, "Parámetro estado inválido.");
    }
  });

  it("rejects invalid pag values", () => {
    for (const pag of ["", "0", "-1", "1.5", "abc", "01a"]) {
      const parsed = parseOrderListParams(new URLSearchParams({ pag }));
      assert.equal(parsed.ok, false, JSON.stringify(pag));
      if (!parsed.ok) assert.equal(parsed.error, "Parámetro pag inválido.");
    }
  });

  it("computes offsets of 30 per page", () => {
    assert.equal(ORDER_PAGE_SIZE, 30);
    assert.equal(orderPageOffset(1), 0);
    assert.equal(orderPageOffset(2), 30);
    assert.equal(orderPageOffset(3), 60);
  });
});

describe("orders domain: pending order guard", () => {
  it("allows a pending online order from either channel", () => {
    assert.deepEqual(checkPendingOrder({ canal: "whatsapp", estado: "pendiente" }), { ok: true });
    assert.deepEqual(checkPendingOrder({ canal: "web", estado: "pendiente" }), { ok: true });
  });

  it("returns not found for a missing sale or a counter sale", () => {
    const expected = { ok: false, reason: "not_found", error: "Pedido no encontrado." };
    assert.deepEqual(checkPendingOrder(null), expected);
    assert.deepEqual(checkPendingOrder({ canal: "mostrador", estado: "pendiente" }), expected);
    assert.deepEqual(checkPendingOrder({ canal: "mostrador", estado: "pagada" }), expected);
  });

  it("reports confirmed and cancelled orders with their messages", () => {
    assert.deepEqual(checkPendingOrder({ canal: "web", estado: "pagada" }), {
      ok: false,
      reason: "confirmed",
      error: "Ese pedido ya fue confirmado.",
    });
    assert.deepEqual(checkPendingOrder({ canal: "whatsapp", estado: "anulada" }), {
      ok: false,
      reason: "cancelled",
      error: "Ese pedido está anulado.",
    });
  });
});

describe("orders domain: formatting and validation", () => {
  it("accepts every payment method listed in metodos-pago", () => {
    for (const metodo of METODOS_PAGO) {
      assert.equal(isPaymentMethod(metodo.valor), true, metodo.valor);
    }
    assert.equal(isPaymentMethod("bitcoin"), false);
    assert.equal(isPaymentMethod(""), false);
  });

  it("formats money with two decimals", () => {
    assert.equal(formatMoney("29.9"), "29.90");
    assert.equal(formatMoney("0"), "0.00");
    assert.equal(formatMoney(5), "5.00");
    assert.equal(formatMoney("1234.5"), "1234.50");
  });

  it("accepts only well-formed UUID order ids", () => {
    assert.equal(isOrderId("11111111-1111-4111-8111-111111111111"), true);
    assert.equal(isOrderId("AAAAAAAA-BBBB-4CCC-8DDD-EEEEEEEEEEEE"), true);
    for (const value of [
      "not-a-uuid",
      "------------------------------------",
      "11111111111141118111111111111111",
      "11111111-1111-4111-8111-11111111111",
      "11111111-1111-4111-8111-1111111111111",
      "11111111-1111-4111-8111-11111111111g",
      "11111111-111-4111-8111-111111111111",
      "1111111111-11-4111-8111-111111111111",
      "11111111-1111-4111-8111-11111111-111",
    ]) {
      assert.equal(isOrderId(value), false, value);
    }
  });
});
