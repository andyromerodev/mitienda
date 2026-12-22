import assert from "node:assert/strict";
import test from "node:test";
import { mensajeDeError } from "./acciones";
import { DomainError, publicErrorMessage } from "./errores";

const FALLBACK = "No se pudo sincronizar el movimiento.";

/** Same shape as Drizzle's DrizzleQueryError: SQL in the message, driver error in `cause`. */
function queryError(causeMessage: string) {
  return new Error('Failed query: insert into "movimientos_inventario" ("id") values ($1)\nparams: secret-id', {
    cause: new Error(causeMessage),
  });
}

test("publicErrorMessage keeps intentional domain messages", () => {
  assert.equal(publicErrorMessage(new DomainError("Variante no encontrada."), FALLBACK), "Variante no encontrada.");
});

test("publicErrorMessage hides unexpected errors", () => {
  assert.equal(publicErrorMessage(queryError("violates check constraint"), FALLBACK), FALLBACK);
  assert.equal(publicErrorMessage(new TypeError("Cannot read properties of undefined"), FALLBACK), FALLBACK);
  assert.equal(publicErrorMessage("boom", FALLBACK), FALLBACK);
});

test("mensajeDeError never exposes a failed query", () => {
  assert.equal(mensajeDeError(queryError("violates check constraint")), "Algo salió mal.");
});

test("mensajeDeError still explains duplicates and row security from a failed query", () => {
  assert.equal(
    mensajeDeError(queryError('duplicate key value violates unique constraint "x"')),
    "Ya existe un registro con ese valor (nombre, SKU o dirección).",
  );
  assert.equal(
    mensajeDeError(queryError('new row violates row-level security policy for table "x"')),
    "No tienes acceso a ese registro.",
  );
});

test("mensajeDeError keeps the message of ordinary errors", () => {
  assert.equal(mensajeDeError(new Error("La nota es muy larga.")), "La nota es muy larga.");
});
