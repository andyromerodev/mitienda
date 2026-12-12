import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_COUNTRY,
  formatCurrency,
  getCountryConfig,
  isValidCountry,
  isValidCurrencyForCountry,
} from "./countries";
import { startOfDayInTimeZone, todayInTimeZone } from "./fechas";
import {
  isValidLocationCode,
  normalizeRegionForCountry,
  secondLevelLocations,
  shortLocationForCountry,
  topLevelLocations,
} from "./locations";
import { paymentMethodsForCountry } from "./metodos-pago";

test("country config defaults to PE and validates supported countries", () => {
  assert.equal(getCountryConfig(null).code, DEFAULT_COUNTRY);
  assert.equal(getCountryConfig("XX").code, "PE");
  assert.equal(getCountryConfig("CU").timeZone, "America/Havana");
  assert.equal(isValidCountry("CU"), true);
  assert.equal(isValidCountry("AR"), false);
});

test("currency validation and formatting support CUP, USD, and non-ISO MLC", () => {
  assert.equal(isValidCurrencyForCountry("PEN", "PE"), true);
  assert.equal(isValidCurrencyForCountry("CUP", "PE"), false);
  assert.equal(isValidCurrencyForCountry("CUP", "CU"), true);
  assert.equal(isValidCurrencyForCountry("MLC", "CU"), true);

  const mlc = formatCurrency(125.5, "MLC", "es-CU");
  assert.match(mlc, /125\.50\s+MLC/);

  const cup = formatCurrency(500, "CUP", "es-CU");
  assert.match(cup, /500/);
});

test("Cuba locations include 16 provinces and validate province/municipality hierarchy", () => {
  const provinces = topLevelLocations("CU");
  assert.equal(provinces.length, 16);

  const habana = provinces.find((p) => p.codigo === "03");
  assert.equal(habana?.nombre, "La Habana");

  const municipios = secondLevelLocations("CU", "03");
  assert.equal(municipios.length, 15);
  assert.equal(isValidLocationCode("CU", "03", 2), true);
  assert.equal(isValidLocationCode("CU", "0313", 4), true);
  assert.equal(isValidLocationCode("CU", "031301", 6), false);

  const normalized = normalizeRegionForCountry("CU", "03", "0313", "031301");
  assert.deepEqual(normalized, { departamento: "03", provincia: "0313", distrito: null });

  assert.equal(shortLocationForCountry("CU", normalized), "Plaza de la Revolución, La Habana");
});

test("payment methods filter per country", () => {
  const pe = paymentMethodsForCountry("PE").map((m) => m.valor);
  assert.deepEqual(pe, ["efectivo", "yape", "plin", "tarjeta"]);

  const cu = paymentMethodsForCountry("CU").map((m) => m.valor);
  assert.deepEqual(cu, ["efectivo", "transfermovil", "enzona", "zelle", "tarjeta"]);
});

test("timezone helpers handle America/Lima and America/Havana DST", () => {
  // 2026-07-15T04:30:00Z is 2026-07-14 23:30 in Lima (UTC-5) and 2026-07-15 00:30 in Havana (UTC-4 EDT).
  const instant = new Date("2026-07-15T04:30:00Z");
  assert.equal(todayInTimeZone("America/Lima", instant), "2026-07-14");
  assert.equal(todayInTimeZone("America/Havana", instant), "2026-07-15");

  const havanaMidnight = startOfDayInTimeZone("2026-07-15", "America/Havana");
  assert.equal(havanaMidnight.toISOString(), "2026-07-15T04:00:00.000Z");
});
