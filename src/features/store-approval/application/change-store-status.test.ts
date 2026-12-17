import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { ChangeStoreStatusUseCase } from "./change-store-status";
import type { IStoreStatusRepository } from "./ports";
import type { StoreStatus } from "../domain/store-approval";

function makeRepo(currentStatus: StoreStatus | null): {
  repo: IStoreStatusRepository;
  updates: Array<{ storeId: string; estado: "activa" | "suspendida" }>;
} {
  const updates: Array<{ storeId: string; estado: "activa" | "suspendida" }> = [];
  const repo: IStoreStatusRepository = {
    getStoreStatus: async () => currentStatus,
    updateStoreStatus: async (storeId, estado) => {
      updates.push({ storeId, estado });
    },
  };
  return { repo, updates };
}

describe("ChangeStoreStatusUseCase", () => {
  it("rejects changing status of a pending store", async () => {
    const { repo, updates } = makeRepo("pendiente");
    const useCase = new ChangeStoreStatusUseCase(repo);

    const result = await useCase.execute("store-1", "activa");

    assert.deepEqual(result, { error: "Apruébala o recházala primero." });
    assert.equal(updates.length, 0);
  });

  it("suspends an active store", async () => {
    const { repo, updates } = makeRepo("activa");
    const useCase = new ChangeStoreStatusUseCase(repo);

    const result = await useCase.execute("store-1", "suspendida");

    assert.deepEqual(result, { ok: "Tienda suspendida." });
    assert.deepEqual(updates, [{ storeId: "store-1", estado: "suspendida" }]);
  });

  it("reactivates a suspended store", async () => {
    const { repo, updates } = makeRepo("suspendida");
    const useCase = new ChangeStoreStatusUseCase(repo);

    const result = await useCase.execute("store-1", "activa");

    assert.deepEqual(result, { ok: "Tienda reactivada." });
    assert.deepEqual(updates, [{ storeId: "store-1", estado: "activa" }]);
  });
});
