import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { STORE_ROLES } from "@/lib/rbac";
import {
  checkSyncWriteAccess,
  rolesForCatalogWrites,
  rolesForInventoryWrites,
  rolesForPosSales,
} from "./write-permissions";

describe("store-membership domain: write permissions", () => {
  it("allows catalog writes for owners, employees and warehouse only", () => {
    assert.deepEqual(rolesForCatalogWrites(), ["dueno", "empleado", "almacen"]);
  });

  it("allows inventory writes for owners, employees and warehouse only", () => {
    assert.deepEqual(rolesForInventoryWrites(), ["dueno", "empleado", "almacen"]);
  });

  it("allows POS sales for owners, employees and cashiers", () => {
    assert.deepEqual(rolesForPosSales(), ["dueno", "empleado", "cajero"]);
  });

  for (const role of STORE_ROLES) {
    it(`maps catalog write access per role (${role})`, () => {
      assert.equal(rolesForCatalogWrites().includes(role), role !== "cajero");
    });

    it(`maps inventory write access per role (${role})`, () => {
      assert.equal(rolesForInventoryWrites().includes(role), role !== "cajero");
    });

    it(`maps POS sale access per role (${role})`, () => {
      assert.equal(rolesForPosSales().includes(role), role !== "almacen");
    });
  }

  describe("checkSyncWriteAccess", () => {
    it("allows cashiers to sync sales", () => {
      assert.deepEqual(checkSyncWriteAccess("cajero", { salesCount: 1, movementsCount: 0 }), { ok: true });
    });

    it("rejects cashiers syncing inventory movements with a clear Spanish message", () => {
      assert.deepEqual(checkSyncWriteAccess("cajero", { salesCount: 0, movementsCount: 1 }), {
        ok: false,
        error: "Tu rol no tiene permiso para sincronizar movimientos de inventario.",
      });
    });

    it("rejects warehouse members syncing sales with a clear Spanish message", () => {
      assert.deepEqual(checkSyncWriteAccess("almacen", { salesCount: 1, movementsCount: 0 }), {
        ok: false,
        error: "Tu rol no tiene permiso para sincronizar ventas.",
      });
    });

    it("allows owners and employees to sync both sales and movements", () => {
      for (const role of ["dueno", "empleado"] as const) {
        assert.deepEqual(checkSyncWriteAccess(role, { salesCount: 2, movementsCount: 3 }), { ok: true });
      }
    });

    it("allows empty batches for every role", () => {
      for (const role of STORE_ROLES) {
        assert.deepEqual(checkSyncWriteAccess(role, { salesCount: 0, movementsCount: 0 }), { ok: true });
      }
    });
  });
});
