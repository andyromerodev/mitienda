import assert from "node:assert/strict";
import test from "node:test";
import { productDeletionError } from "./product-deletion-error";

const HAS_SALES = "Este producto tiene ventas registradas. Despublícalo en lugar de borrarlo.";

/** Same shape as Drizzle's DrizzleQueryError around a Postgres driver error. */
function queryError(message: string, code: string) {
  return new Error('Failed query: delete from "productos" where "productos"."id" = $1\nparams: secret-id', {
    cause: Object.assign(new Error(message), { code }),
  });
}

test("a product with sales explains why it cannot be deleted", () => {
  const error = queryError('update or delete on table "variantes" violates foreign key constraint "x" on table "ventas_items"', "23503");
  assert.equal(productDeletionError(error), HAS_SALES);
});

test("a restrict violation is explained the same way", () => {
  const error = queryError('update or delete on table "variantes" violates RESTRICT setting of foreign key constraint "x"', "23001");
  assert.equal(productDeletionError(error), HAS_SALES);
});

test("other failed queries stay hidden", () => {
  assert.equal(productDeletionError(queryError('new row violates check constraint "x"', "23514")), "Algo salió mal.");
});

test("ordinary errors keep their message", () => {
  assert.equal(productDeletionError(new Error("No tienes permiso.")), "No tienes permiso.");
});
