import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { Tienda } from "@/db/schema";
import { suscripcionVigente } from "./suscripcion";

function makeStore(overrides: Partial<Tienda>): Tienda {
  return {
    id: "store-1",
    slug: "mi-tienda",
    nombre: "Mi Tienda",
    rubro: "otro",
    descripcion: null,
    logoUrl: null,
    whatsapp: null,
    direccion: null,
    pais: "PE",
    moneda: "PEN",
    color: null,
    estado: "prueba",
    planId: "basico",
    planVenceEn: new Date(Date.now() + 86_400_000),
    departamento: null,
    provincia: null,
    distrito: null,
    lat: null,
    lng: null,
    enDirectorio: true,
    createdAt: new Date(),
    ...overrides,
  };
}

describe("suscripcionVigente", () => {
  it("returns false for pending stores even if planVenceEn is set", () => {
    assert.equal(suscripcionVigente(makeStore({ estado: "pendiente", planVenceEn: null })), false);
    assert.equal(suscripcionVigente(makeStore({ estado: "pendiente" })), false);
  });

  it("returns false for suspended or expired stores", () => {
    assert.equal(suscripcionVigente(makeStore({ estado: "suspendida" })), false);
    assert.equal(suscripcionVigente(makeStore({ estado: "activa", planVenceEn: new Date(Date.now() - 1000) })), false);
  });

  it("returns true for active or trial stores with future expiration", () => {
    assert.equal(suscripcionVigente(makeStore({ estado: "prueba" })), true);
    assert.equal(suscripcionVigente(makeStore({ estado: "activa" })), true);
  });
});
