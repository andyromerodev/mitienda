import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  assertPanelMemberAccess,
  canChangeStoreStatus,
  canCreateStore,
  computeTrialExpiration,
  isPanelAccessible,
  isStorePending,
  isStorePubliclyVisible,
  validateRejectionReason,
} from "./store-approval";

describe("store-approval domain", () => {
  describe("canCreateStore", () => {
    it("allows creation when user has no pending/trial stores and daily cap is not reached", () => {
      const result = canCreateStore({
        pendingOrTrialCount: 0,
        maxPerUser: 1,
        dailyNewCount: 5,
        dailyCap: 20,
      });
      assert.deepEqual(result, { allowed: true });
    });

    it("blocks creation when user already has a pending or trial store", () => {
      const result = canCreateStore({
        pendingOrTrialCount: 1,
        maxPerUser: 1,
        dailyNewCount: 0,
        dailyCap: 20,
      });
      assert.equal(result.allowed, false);
      if (!result.allowed) {
        assert.equal(result.reason, "user_limit");
        assert.equal(result.message, "Ya tienes una tienda en revisión o en prueba.");
      }
    });

    it("blocks creation when daily cap is reached", () => {
      const result = canCreateStore({
        pendingOrTrialCount: 0,
        maxPerUser: 1,
        dailyNewCount: 20,
        dailyCap: 20,
      });
      assert.equal(result.allowed, false);
      if (!result.allowed) {
        assert.equal(result.reason, "daily_limit");
      }
    });
  });

  describe("visibility and panel access", () => {
    const now = new Date("2026-12-17T12:00:00Z");
    const future = new Date("2026-12-24T12:00:00Z");
    const past = new Date("2026-12-10T12:00:00Z");

    it("treats pending stores as not publicly visible and panel-inaccessible", () => {
      assert.equal(isStorePending("pendiente"), true);
      assert.equal(isStorePending("prueba"), false);
      assert.equal(isPanelAccessible("pendiente"), false);
      assert.equal(isPanelAccessible("prueba"), true);
      assert.equal(isStorePubliclyVisible({ estado: "pendiente", planVenceEn: null }, now), false);
      assert.equal(isStorePubliclyVisible({ estado: "pendiente", planVenceEn: future }, now), false);
    });

    it("treats suspended or expired stores as not publicly visible", () => {
      assert.equal(isStorePubliclyVisible({ estado: "suspendida", planVenceEn: future }, now), false);
      assert.equal(isStorePubliclyVisible({ estado: "activa", planVenceEn: past }, now), false);
      assert.equal(isStorePubliclyVisible({ estado: "prueba", planVenceEn: null }, now), false);
    });

    it("treats active or trial stores with future expiration as publicly visible", () => {
      assert.equal(isStorePubliclyVisible({ estado: "prueba", planVenceEn: future }, now), true);
      assert.equal(isStorePubliclyVisible({ estado: "activa", planVenceEn: future }, now), true);
    });
  });

  describe("assertPanelMemberAccess", () => {
    it("throws when store is pending and allowPending is not set", () => {
      assert.throws(
        () => assertPanelMemberAccess("pendiente"),
        { message: "Tu tienda está pendiente de aprobación." },
      );
    });

    it("allows pending store when allowPending is true (for layout waiting page)", () => {
      assert.doesNotThrow(() => assertPanelMemberAccess("pendiente", { allowPending: true }));
    });

    it("allows non-pending stores", () => {
      assert.doesNotThrow(() => assertPanelMemberAccess("prueba"));
      assert.doesNotThrow(() => assertPanelMemberAccess("activa"));
    });
  });

  describe("canChangeStoreStatus", () => {
    it("rejects changing status of a pending store", () => {
      assert.deepEqual(canChangeStoreStatus("pendiente"), {
        ok: false,
        error: "Apruébala o recházala primero.",
      });
    });

    it("allows changing status of non-pending stores", () => {
      assert.deepEqual(canChangeStoreStatus("activa"), { ok: true });
      assert.deepEqual(canChangeStoreStatus("suspendida"), { ok: true });
      assert.deepEqual(canChangeStoreStatus("prueba"), { ok: true });
    });
  });

  describe("computeTrialExpiration", () => {
    const now = new Date("2026-12-17T12:00:00Z");

    it("computes planVenceEn = now + trialDays", () => {
      const expiresAt = computeTrialExpiration(7, now);
      assert.equal(expiresAt.toISOString(), "2026-12-24T12:00:00.000Z");
    });
  });

  describe("validateRejectionReason", () => {
    it("requires a non-empty reason", () => {
      const result = validateRejectionReason("   ");
      assert.equal(result.ok, false);
    });

    it("accepts a valid reason and trims it", () => {
      const result = validateRejectionReason("  Falta información del negocio  ");
      assert.deepEqual(result, {
        ok: true,
        reason: "Falta información del negocio",
      });
    });
  });
});
