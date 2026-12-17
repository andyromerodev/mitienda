import assert from "node:assert/strict";
import test from "node:test";
import { deleteClientAccount } from "./delete-client-account";
import type { IAccountDeletionGateway, IAuthRateLimiter } from "./ports";

const allowAll: IAuthRateLimiter = {
  async allowLogin() {
    return true;
  },
  async allowSignup() {
    return true;
  },
};

const denyLogin: IAuthRateLimiter = {
  async allowLogin() {
    return false;
  },
  async allowSignup() {
    return true;
  },
};

test("deleteClientAccount returns 429 when rate limited without calling gateway", async () => {
  let called = false;
  const gateway: IAccountDeletionGateway = {
    async hasStoreMembership() {
      called = true;
      return false;
    },
    async verifyPassword() {
      called = true;
      return true;
    },
    async authenticate() {
      called = true;
      return { userId: "u1" };
    },
    async clearSession() {
      called = true;
      return undefined;
    },
    async deleteUserAndClearSession() {
      called = true;
      return undefined;
    },
  };

  const result = await deleteClientAccount({
    user: { id: "u1", email: "ana@tienda.cu" },
    password: "password123",
    ip: "1.2.3.4",
    headers: new Headers(),
    rateLimiter: denyLogin,
    gateway,
  });

  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.status, 429);
  assert.equal(called, false);
});

test("deleteClientAccount returns 409 when user has store membership", async () => {
  let deleted = false;
  const gateway: IAccountDeletionGateway = {
    async hasStoreMembership() {
      return true;
    },
    async verifyPassword() {
      return true;
    },
    async authenticate() {
      return { userId: "u1" };
    },
    async clearSession() {
      return undefined;
    },
    async deleteUserAndClearSession() {
      deleted = true;
      return undefined;
    },
  };

  const result = await deleteClientAccount({
    user: { id: "u1", email: "ana@tienda.cu" },
    password: "password123",
    ip: "1.2.3.4",
    headers: new Headers(),
    rateLimiter: allowAll,
    gateway,
  });

  assert.deepEqual(result, {
    ok: false,
    status: 409,
    error: "Tu cuenta administra una tienda. Escríbenos para eliminarla.",
  });
  assert.equal(deleted, false);
});

test("deleteClientAccount returns 400 on wrong password without deleting", async () => {
  let deleted = false;
  const gateway: IAccountDeletionGateway = {
    async hasStoreMembership() {
      return false;
    },
    async verifyPassword() {
      return false;
    },
    async authenticate() {
      return null;
    },
    async clearSession() {
      return undefined;
    },
    async deleteUserAndClearSession() {
      deleted = true;
      return undefined;
    },
  };

  const result = await deleteClientAccount({
    user: { id: "u1", email: "ana@tienda.cu" },
    password: "wrong",
    ip: "1.2.3.4",
    headers: new Headers(),
    rateLimiter: allowAll,
    gateway,
  });

  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.status, 400);
  assert.equal(deleted, false);
});

test("deleteClientAccount deletes user and returns cookie response on valid password", async () => {
  let deletedUserId: string | null = null;
  const cookieRes = new Response(null, { status: 200 });
  const gateway: IAccountDeletionGateway = {
    async hasStoreMembership() {
      return false;
    },
    async verifyPassword() {
      return true;
    },
    async authenticate() {
      return { userId: "u1" };
    },
    async clearSession() {
      return undefined;
    },
    async deleteUserAndClearSession(userId) {
      deletedUserId = userId;
      return cookieRes;
    },
  };

  const result = await deleteClientAccount({
    user: { id: "u1", email: "ana@tienda.cu" },
    password: "password123",
    ip: "1.2.3.4",
    headers: new Headers(),
    rateLimiter: allowAll,
    gateway,
  });

  assert.equal(deletedUserId, "u1");
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.status, 200);
    assert.equal(result.cookieSource, cookieRes);
  }
});
