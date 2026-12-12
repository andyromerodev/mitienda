import assert from "node:assert/strict";
import test from "node:test";
import { MAX_SYNC_BATCH, parseSyncPayload } from "./offline-sync";

const UUID1 = "11111111-1111-4111-8111-111111111111";
const UUID2 = "22222222-2222-4222-8222-222222222222";
const UUID3 = "33333333-3333-4333-8333-333333333333";

test("parseSyncPayload accepts valid offline sales and inventory movements", () => {
  const res = parseSyncPayload({
    ventas: [
      {
        clientId: UUID1,
        metodoPago: "transfermovil",
        clienteNombre: "Cliente Estatal",
        listaPrecioId: UUID2,
        items: [{ varianteId: UUID3, cantidad: 5 }],
      },
    ],
    movimientos: [
      {
        clientMutationId: UUID2,
        varianteId: UUID3,
        tipo: "entrada",
        cantidad: 20,
        nota: "Reposición offline",
      },
    ],
  });
  assert.equal(res.success, true);
});

test("parseSyncPayload rejects zero-quantity movements and oversized batches", () => {
  const zeroQty = parseSyncPayload({
    movimientos: [{ clientMutationId: UUID1, varianteId: UUID2, tipo: "ajuste", cantidad: 0 }],
  });
  assert.equal(zeroQty.success, false);

  const oversized = parseSyncPayload({
    movimientos: Array.from({ length: MAX_SYNC_BATCH + 1 }, (_, i) => ({
      clientMutationId: `11111111-1111-4111-8111-${String(i).padStart(12, "0")}`,
      varianteId: UUID2,
      tipo: "entrada" as const,
      cantidad: 1,
    })),
  });
  assert.equal(oversized.success, false);
});
