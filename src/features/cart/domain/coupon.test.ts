import assert from "node:assert/strict";
import { test } from "node:test";
import { couponStatus, discountFor, normalizeCode } from "./coupon";

const NOW = new Date("2026-06-01T00:00:00Z");
const PAST = new Date("2026-05-01T00:00:00Z");
const FUTURE = new Date("2026-07-01T00:00:00Z");
const base = { active: true, startsAt: null, endsAt: null, maxUses: null };

test("normalizeCode strips accents, spaces and symbols", () => {
  assert.equal(normalizeCode("verano 10"), "VERANO10");
  assert.equal(normalizeCode("Niño-5%"), "NINO-5");
});

test("discountFor rounds to cents and never exceeds the subtotal", () => {
  assert.equal(discountFor({ type: "porcentaje", value: "10" }, 33.35), 3.34);
  assert.equal(discountFor({ type: "porcentaje", value: "150" }, 40), 40);
  assert.equal(discountFor({ type: "monto", value: "5.00" }, 20), 5);
  assert.equal(discountFor({ type: "monto", value: "50.00" }, 20), 20);
  assert.equal(discountFor({ type: "monto", value: "-5" }, 20), 0);
});

test("couponStatus reports the first blocking state", () => {
  assert.equal(couponStatus(base, 0, NOW), "activo");
  assert.equal(couponStatus({ ...base, active: false, endsAt: PAST }, 0, NOW), "pausado");
  assert.equal(couponStatus({ ...base, endsAt: NOW, maxUses: 1 }, 1, NOW), "vencido");
  assert.equal(couponStatus({ ...base, maxUses: 2, startsAt: FUTURE }, 2, NOW), "agotado");
  assert.equal(couponStatus({ ...base, startsAt: FUTURE }, 0, NOW), "programado");
});
