import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ErrorApi } from "@/lib/api-app-response";
import { createProductRoute } from "./product-route";

const ID = "11111111-1111-1111-1111-111111111111";
const OTHER_ID = "AAAAAAAA-BBBB-4CCC-8DDD-EEEEEEEEEEEE";

function setup(member: () => Promise<unknown> = async () => ({})) {
  const calls: Record<string, string>[] = [];
  const handler = createProductRoute({ miembroApi: member, roles: ["dueno"] }, async (_req, params) => {
    calls.push(params);
    return new Response("done");
  });
  const call = (params: { slug: string } & Record<string, string>) =>
    handler(new Request("https://example.test/x"), { params: Promise.resolve(params) });
  return { calls, call };
}

describe("products application: product route guard", () => {
  it("runs the action when every id is a UUID", async () => {
    const { calls, call } = setup();

    const response = await call({ slug: "bodega", id: ID, varianteId: OTHER_ID });

    assert.equal(await response.text(), "done");
    assert.deepEqual(calls, [{ slug: "bodega", id: ID, varianteId: OTHER_ID }]);
  });

  for (const [name, bad] of [
    ["id", "nope"],
    ["id", "-".repeat(36)],
    ["varianteId", "123"],
    ["imagenId", "a".repeat(36)],
  ]) {
    it(`answers 404 for ${name}=${bad} without running the action`, async () => {
      const { calls, call } = setup();

      const response = await call({ slug: "bodega", id: ID, [name]: bad });

      assert.equal(response.status, 404);
      assert.deepEqual(calls, []);
    });
  }

  it("checks membership before looking at the ids", async () => {
    const { calls, call } = setup(async () => {
      throw new ErrorApi(403, "No tienes permiso para esta acción.");
    });

    const response = await call({ slug: "bodega", id: "nope" });

    assert.equal(response.status, 403);
    assert.deepEqual(calls, []);
  });
});
