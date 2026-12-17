import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { ApproveStoreUseCase } from "./approve-store";
import { RejectStoreUseCase } from "./reject-store";
import type { IStoreApprovalMailer, IStoreApprovalRepository, PendingStoreSnapshot } from "./ports";

function makeSnapshot(overrides: Partial<PendingStoreSnapshot> = {}): PendingStoreSnapshot {
  return {
    id: "store-1",
    nombre: "Bodega Sol",
    slug: "bodega-sol",
    estado: "pendiente",
    ownerEmail: "owner@example.com",
    ownerName: "Ana",
    ...overrides,
  };
}

function makeFakeDeps(options: {
  approveResult?: PendingStoreSnapshot | null;
  rejectResult?: PendingStoreSnapshot | null;
  failEmail?: boolean;
} = {}) {
  const approvedCalls: Array<{ storeId: string; planVenceEn: Date }> = [];
  const rejectedCalls: string[] = [];
  const sentEmails: Array<{ kind: "approved" | "rejected"; to: string; storeName: string; extra: string }> = [];

  const repo: IStoreApprovalRepository = {
    approvePendingStore: async (storeId, planVenceEn) => {
      approvedCalls.push({ storeId, planVenceEn });
      return options.approveResult === undefined ? makeSnapshot() : options.approveResult;
    },
    rejectPendingStore: async (storeId) => {
      rejectedCalls.push(storeId);
      return options.rejectResult === undefined ? makeSnapshot() : options.rejectResult;
    },
  };

  const mailer: IStoreApprovalMailer = {
    sendApprovedEmail: async ({ to, storeName, panelUrl }) => {
      if (options.failEmail) throw new Error("Brevo down");
      sentEmails.push({ kind: "approved", to, storeName, extra: panelUrl });
    },
    sendRejectedEmail: async ({ to, storeName, reason }) => {
      if (options.failEmail) throw new Error("Brevo down");
      sentEmails.push({ kind: "rejected", to, storeName, extra: reason });
    },
  };

  return { repo, mailer, approvedCalls, rejectedCalls, sentEmails };
}

describe("ApproveStoreUseCase", () => {
  const now = new Date("2026-12-17T12:00:00Z");

  it("approves a pending store, sets trial end date, and emails the owner", async () => {
    const { repo, mailer, approvedCalls, sentEmails } = makeFakeDeps();
    const useCase = new ApproveStoreUseCase(repo, mailer, {
      trialDays: 7,
      panelUrlForSlug: (slug) => `https://mitienda.pe/panel/${slug}`,
    });

    const result = await useCase.execute("store-1", now);

    assert.deepEqual(result, { ok: "Tienda aprobada." });
    assert.equal(approvedCalls.length, 1);
    assert.equal(approvedCalls[0].planVenceEn.toISOString(), "2026-12-24T12:00:00.000Z");
    assert.deepEqual(sentEmails, [
      {
        kind: "approved",
        to: "owner@example.com",
        storeName: "Bodega Sol",
        extra: "https://mitienda.pe/panel/bodega-sol",
      },
    ]);
  });

  it("is idempotent when store is already approved or not pending", async () => {
    const { repo, mailer, sentEmails } = makeFakeDeps({ approveResult: null });
    const useCase = new ApproveStoreUseCase(repo, mailer, {
      trialDays: 7,
      panelUrlForSlug: (slug) => `https://mitienda.pe/panel/${slug}`,
    });

    const result = await useCase.execute("store-1", now);

    assert.deepEqual(result, { ok: "La tienda ya fue revisada." });
    assert.equal(sentEmails.length, 0);
  });

  it("keeps approval when email fails and reports warning message", async () => {
    const { repo, mailer, approvedCalls } = makeFakeDeps({ failEmail: true });
    const useCase = new ApproveStoreUseCase(repo, mailer, {
      trialDays: 7,
      panelUrlForSlug: (slug) => `https://mitienda.pe/panel/${slug}`,
    });

    const result = await useCase.execute("store-1", now);

    assert.equal(approvedCalls.length, 1);
    assert.deepEqual(result, { ok: "Aprobada, pero no se pudo enviar el correo.", warning: true });
  });
});

describe("RejectStoreUseCase", () => {
  it("requires a rejection reason before touching repository or mailer", async () => {
    const { repo, mailer, rejectedCalls, sentEmails } = makeFakeDeps();
    const useCase = new RejectStoreUseCase(repo, mailer);

    const result = await useCase.execute("store-1", "   ");

    assert.deepEqual(result, { error: "Ingresa el motivo del rechazo." });
    assert.equal(rejectedCalls.length, 0);
    assert.equal(sentEmails.length, 0);
  });

  it("deletes the pending store and emails the owner with the trimmed reason", async () => {
    const { repo, mailer, rejectedCalls, sentEmails } = makeFakeDeps();
    const useCase = new RejectStoreUseCase(repo, mailer);

    const result = await useCase.execute("store-1", "  Rubro no permitido  ");

    assert.deepEqual(result, { ok: "Tienda rechazada." });
    assert.deepEqual(rejectedCalls, ["store-1"]);
    assert.deepEqual(sentEmails, [
      {
        kind: "rejected",
        to: "owner@example.com",
        storeName: "Bodega Sol",
        extra: "Rubro no permitido",
      },
    ]);
  });

  it("is idempotent when store is no longer pending", async () => {
    const { repo, mailer, sentEmails } = makeFakeDeps({ rejectResult: null });
    const useCase = new RejectStoreUseCase(repo, mailer);

    const result = await useCase.execute("store-1", "Motivo");

    assert.deepEqual(result, { ok: "La tienda ya fue revisada." });
    assert.equal(sentEmails.length, 0);
  });

  it("keeps rejection when email fails and reports warning message", async () => {
    const { repo, mailer, rejectedCalls } = makeFakeDeps({ failEmail: true });
    const useCase = new RejectStoreUseCase(repo, mailer);

    const result = await useCase.execute("store-1", "Motivo válido");

    assert.deepEqual(rejectedCalls, ["store-1"]);
    assert.deepEqual(result, { ok: "Rechazada, pero no se pudo enviar el correo.", warning: true });
  });
});
