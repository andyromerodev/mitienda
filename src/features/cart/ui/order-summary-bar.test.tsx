import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { formatoMoneda } from "@/lib/utils";
import { OrderSummaryView } from "./order-summary-view";

const render = (units: number, total: number) =>
  renderToStaticMarkup(<OrderSummaryView units={units} total={total} currency="PEN" onOpen={() => {}} />);

test("renders nothing for an empty order", () => {
  assert.equal(render(0, 0), "");
});

test("shows the units, the total and the button", () => {
  const html = render(3, 61);
  assert.ok(html.includes("3 productos"));
  assert.ok(html.includes(formatoMoneda(61, "PEN")));
  assert.ok(html.includes("Ver pedido"));
});

test("uses the singular for one unit", () => {
  const html = render(1, 12);
  assert.ok(html.includes("1 producto"));
  assert.ok(!html.includes("1 productos"));
});
