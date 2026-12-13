import assert from "node:assert/strict";
import test from "node:test";
import { leerPunto, parseOptionalCoordinates } from "./geo";

test("parseOptionalCoordinates clears both fields and rejects a single side", () => {
  assert.deepEqual(parseOptionalCoordinates("", "  "), { ok: true, lat: null, lng: null });
  assert.deepEqual(parseOptionalCoordinates("-12.05", ""), { ok: false, reason: "pair" });
  assert.deepEqual(parseOptionalCoordinates("95", "-77"), { ok: false, reason: "range" });
});

test("parseOptionalCoordinates keeps a point inside Earth and rounds to 6 decimals", () => {
  assert.deepEqual(parseOptionalCoordinates("-12.0463749", "-77.042793"), {
    ok: true,
    lat: -12.046375,
    lng: -77.042793,
  });
});

test("leerPunto ignores a broken point and defaults the radius", () => {
  assert.equal(leerPunto("-12.1", undefined, "5"), undefined);
  assert.deepEqual(leerPunto("-12.1", "-77.0", "7"), { lat: -12.1, lng: -77, km: 10 });
  assert.deepEqual(leerPunto("-12.1", "-77.0", "25"), { lat: -12.1, lng: -77, km: 25 });
});
