import assert from "node:assert/strict";
import test from "node:test";
import {
  canAccessInventory,
  canAccessOrders,
  canAccessPOS,
  canManageCatalog,
  canViewFinancials,
  isOwner,
} from "./rbac";

test("dueno has full access including financials", () => {
  assert.equal(isOwner("dueno"), true);
  assert.equal(canAccessPOS("dueno"), true);
  assert.equal(canAccessOrders("dueno"), true);
  assert.equal(canManageCatalog("dueno"), true);
  assert.equal(canAccessInventory("dueno"), true);
  assert.equal(canViewFinancials("dueno"), true);
});

test("cajero can only access POS and orders, never financials or inventory", () => {
  assert.equal(isOwner("cajero"), false);
  assert.equal(canAccessPOS("cajero"), true);
  assert.equal(canAccessOrders("cajero"), true);
  assert.equal(canManageCatalog("cajero"), false);
  assert.equal(canAccessInventory("cajero"), false);
  assert.equal(canViewFinancials("cajero"), false);
});

test("almacen can only manage catalog and inventory, never POS or financials", () => {
  assert.equal(isOwner("almacen"), false);
  assert.equal(canAccessPOS("almacen"), false);
  assert.equal(canAccessOrders("almacen"), false);
  assert.equal(canManageCatalog("almacen"), true);
  assert.equal(canAccessInventory("almacen"), true);
  assert.equal(canViewFinancials("almacen"), false);
});
