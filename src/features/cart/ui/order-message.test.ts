import assert from "node:assert/strict";
import { test } from "node:test";
import { formatoMoneda } from "@/lib/utils";
import { orderMessage } from "./order-message";

test("builds the WhatsApp text", () => {
  const money = (n: number) => formatoMoneda(n, "PEN");
  const text = orderMessage({
    number: 7,
    lines: [{ description: "Polo (M)", quantity: 2, price: "10.00" }],
    total: 18,
    currency: "PEN",
    extras: ["Cupón TEN"],
    customer: { name: " Ana ", phone: "999", fulfillment: "delivery", address: "Av. 1", note: "" },
  });
  assert.equal(
    text,
    ["Hola, quiero hacer este pedido (#7):", `• 2 × Polo (M) — ${money(20)}`, "Cupón TEN", `Total: ${money(18)}`, "Entrega: Delivery a Av. 1", "Nombre: Ana / Teléfono: 999"].join("\n"),
  );
});
