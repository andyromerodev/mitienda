import assert from "node:assert/strict";
import test from "node:test";
import { deleteAccountByCredentials } from "./delete-account-by-credentials";
import { STORE_ADMIN_DELETE_BLOCKED_MESSAGE } from "./delete-client-account";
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

test("deleteAccountByCredentials returns 429 when rate limited without calling gateway", async () => {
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

  const result = await deleteAccountByCredentials({
    email: "ana@tienda.cu",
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

test("deleteAccountByCredentials returns generic error on bad credentials without checking membership", async () => {
  const calls: string[] = [];
  const gateway: IAccountDeletionGateway = {
    async hasStoreMembership() {
      calls.push("hasStoreMembership");
      return false;
    },
    async verifyPassword() {
      return false;
    },
    async authenticate() {
      calls.push("authenticate");
      return null;
    },
    async clearSession() {
      calls.push("clearSession");
      return undefined;
    },
    async deleteUserAndClearSession() {
      calls.push("deleteUserAndClearSession");
      return undefined;
    },
  };

  const result = await deleteAccountByCredentials({
    email: "unknown@tienda.cu",
    password: "wrong",
    ip: "1.2.3.4",
    headers: new Headers(),
    rateLimiter: allowAll,
    gateway,
  });

  assert.deepEqual(result, {
    ok: false,
    status: 400,
    error: "Correo o contraseña incorrectos.",
  });
  assert.deepEqual(calls, ["authenticate"]);
});

test("deleteAccountByCredentials signs out and blocks when user is a store member", async () => {
  const calls: string[] = [];
  const gateway: IAccountDeletionGateway = {
    async hasStoreMembership() {
      calls.push("hasStoreMembership");
      return true;
    },
    async verifyPassword() {
      return true;
    },
    async authenticate() {
      calls.push("authenticate");
      return { userId: "u1", sessionToken: "tok-1" };
    },
    async clearSession(_headers, sessionToken) {
      calls.push(`clearSession:${sessionToken}`);
      return undefined;
    },
    async deleteUserAndClearSession() {
      calls.push("deleteUserAndClearSession");
      return undefined;
    },
  };

  const result = await deleteAccountByCredentials({
    email: "owner@tienda.cu",
    password: "password123",
    ip: "1.2.3.4",
    headers: new Headers(),
    rateLimiter: allowAll,
    gateway,
  });

  assert.deepEqual(result, {
    ok: false,
    status: 409,
    error: STORE_ADMIN_DELETE_BLOCKED_MESSAGE,
  });
  assert.deepEqual(calls, ["authenticate", "hasStoreMembership", "clearSession:tok-1"]);
});

test("deleteAccountByCredentials runs checks in order and deletes on success", async () => {
  const calls: string[] = [];
  const cookieRes = new Response(null, { status: 200 });
  const gateway: IAccountDeletionGateway = {
    async hasStoreMembership(userId) {
      calls.push(`hasStoreMembership:${userId}`);
      return false;
    },
    async verifyPassword() {
      return true;
    },
    async authenticate(email) {
      calls.push(`authenticate:${email}`);
      return { userId: "u1" };
    },
    async clearSession() {
      calls.push("clearSession");
      return undefined;
    },
    async deleteUserAndClearSession(userId) {
      calls.push(`deleteUserAndClearSession:${userId}`);
      return cookieRes;
    },
  };

  const result = await deleteAccountByCredentials({
    email: "  Ana@Tienda.CU ",
    password: "password123",
    ip: "1.2.3.4",
    headers: new Headers(),
    rateLimiter: allowAll,
    gateway,
  });

  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.status, 200);
    assert.equal(result.cookieSource, cookieRes);
  }
  assert.deepEqual(calls, [
    "authenticate:ana@tienda.cu",
    "hasStoreMembership:u1",
    "deleteUserAndClearSession:u1",
  ]);
});
