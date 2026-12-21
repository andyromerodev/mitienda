import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { permissionsForRole } from "./member-permissions";

describe("store-membership domain: permissionsForRole", () => {
  it("gives dueno every permission including financials", () => {
    assert.deepEqual(permissionsForRole("dueno"), {
      caja: true,
      pedidos: true,
      catalogo: true,
      inventario: true,
      finanzas: true,
    });
  });

  it("gives empleado everything except financials", () => {
    assert.deepEqual(permissionsForRole("empleado"), {
      caja: true,
      pedidos: true,
      catalogo: true,
      inventario: true,
      finanzas: false,
    });
  });

  it("gives cajero only caja and pedidos", () => {
    assert.deepEqual(permissionsForRole("cajero"), {
      caja: true,
      pedidos: true,
      catalogo: false,
      inventario: false,
      finanzas: false,
    });
  });

  it("gives almacen only catalogo and inventario", () => {
    assert.deepEqual(permissionsForRole("almacen"), {
      caja: false,
      pedidos: false,
      catalogo: true,
      inventario: true,
      finanzas: false,
    });
  });
});
