import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { CreateStoreUseCase } from "./create-store";
import type { IStoreRequestRepository, NewPendingStoreInput } from "./ports";

function makeRepo(overrides: Partial<IStoreRequestRepository> = {}): {
  repo: IStoreRequestRepository;
  inserted: NewPendingStoreInput[];
} {
  const inserted: NewPendingStoreInput[] = [];
  const repo: IStoreRequestRepository = {
    countPendingOrTrialByOwner: async () => 0,
    countCreatedSince: async () => 0,
    createPendingStore: async (input) => {
      inserted.push(input);
    },
    ...overrides,
  };
  return { repo, inserted };
}

const baseInput = {
  ownerId: "user-1",
  nombre: "Bodega Sol",
  slug: "bodega-sol",
  rubro: "bodega",
  whatsapp: "51999888777",
  pais: "PE",
  moneda: "PEN",
  departamento: "15",
  provincia: "1501",
  distrito: "150101",
};

describe("CreateStoreUseCase", () => {
  it("creates a pending store with planVenceEn = null when limits allow", async () => {
    const { repo, inserted } = makeRepo();
    const useCase = new CreateStoreUseCase(repo, { maxPerUser: 1, dailyCap: 20 });

    const result = await useCase.execute(baseInput);

    assert.deepEqual(result, { ok: true, slug: "bodega-sol" });
    assert.equal(inserted.length, 1);
    assert.equal(inserted[0].estado, "pendiente");
    assert.equal(inserted[0].planVenceEn, null);
    assert.equal(inserted[0].planId, "basico");
    assert.equal(inserted[0].ownerId, "user-1");
  });

  it("rejects when user already has a pending or trial store", async () => {
    const { repo, inserted } = makeRepo({
      countPendingOrTrialByOwner: async () => 1,
    });
    const useCase = new CreateStoreUseCase(repo, { maxPerUser: 1, dailyCap: 20 });

    const result = await useCase.execute(baseInput);

    assert.deepEqual(result, {
      ok: false,
      error: "Ya tienes una tienda en revisión o en prueba.",
    });
    assert.equal(inserted.length, 0);
  });

  it("rejects when daily cap is reached", async () => {
    const { repo, inserted } = makeRepo({
      countCreatedSince: async () => 20,
    });
    const useCase = new CreateStoreUseCase(repo, { maxPerUser: 1, dailyCap: 20 });

    const result = await useCase.execute(baseInput);

    assert.equal(result.ok, false);
    assert.equal(inserted.length, 0);
  });
});
