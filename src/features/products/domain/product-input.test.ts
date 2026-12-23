import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseClientId, parseOffset } from "./product-input";

const ID = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";

describe("products domain: client id", () => {
  it("is optional", () => {
    for (const value of [null, undefined, ""]) assert.deepEqual(parseClientId(value), { ok: true, id: null });
  });

  it("is lowercased, as the database returns it", () => {
    assert.deepEqual(parseClientId(ID.toUpperCase()), { ok: true, id: ID });
  });

  it("rejects anything that is not a UUID", () => {
    for (const value of ["1", "-".repeat(36), `${ID}x`]) assert.deepEqual(parseClientId(value), { ok: false });
  });
});

describe("products domain: list offset", () => {
  it("starts at zero when absent", () => {
    assert.equal(parseOffset(null), 0);
  });

  it("accepts non-negative integers", () => {
    assert.equal(parseOffset("400"), 400);
  });

  it("rejects the rest", () => {
    for (const value of ["", "-1", "1.5", "abc", "9".repeat(30)]) assert.equal(parseOffset(value), null);
  });
});
