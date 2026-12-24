import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createOnce, withClientId } from "./create-once";

const ID = "11111111-1111-1111-1111-111111111111";

/** A table keyed by id; `insert` returns null when the id is already taken. */
function table(rows: string[] = [], hidden: string[] = []) {
  const inserted: (string | null)[] = [];
  return {
    inserted,
    exists: async (id: string) => rows.includes(id),
    insert: async (id: string | null) => {
      if (id && (rows.includes(id) || hidden.includes(id))) return null;
      inserted.push(id);
      const created = id ?? "generated";
      rows.push(created);
      return created;
    },
  };
}

describe("products application: create once", () => {
  it("creates with a generated id when the client sends none", async () => {
    const rows = table();

    assert.equal(await createOnce({ clientId: null, ...rows }), "generated");
    assert.deepEqual(rows.inserted, [null]);
  });

  it("uses the client id and does not create again on a repeat", async () => {
    const rows = table();

    assert.equal(await createOnce({ clientId: ID, ...rows }), ID);
    assert.equal(await createOnce({ clientId: ID, ...rows }), ID);
    assert.deepEqual(rows.inserted, [ID]);
  });

  it("answers with the row a concurrent request created first", async () => {
    let lookups = 0;

    const id = await createOnce({
      clientId: ID,
      exists: async () => ++lookups > 1,
      insert: async () => null,
    });

    assert.equal(id, ID);
  });

  it("fails when the id belongs to a row this store cannot see", async () => {
    const rows = table([], [ID]);

    await assert.rejects(createOnce({ clientId: ID, ...rows }), /Ya existe/);
  });
});

describe("products application: created id in the response", () => {
  it("adds the client id to a successful response", async () => {
    const response = await withClientId(Response.json({ ok: true, mensaje: "Variante agregada." }), ID.toUpperCase());

    assert.deepEqual(await response.json(), { ok: true, mensaje: "Variante agregada.", id: ID });
  });

  it("leaves errors and requests without client id as they are", async () => {
    const error = await withClientId(Response.json({ error: "x" }, { status: 400 }), ID);
    const plain = await withClientId(Response.json({ ok: true, mensaje: null }), null);

    assert.equal(error.status, 400);
    assert.deepEqual(await error.json(), { error: "x" });
    assert.deepEqual(await plain.json(), { ok: true, mensaje: null });
  });
});
