import assert from "node:assert/strict";
import test from "node:test";
import { clientIpFromHeaders } from "../domain/auth-rate-limit";
import type { IAuthRateLimiter } from "./ports";
import {
  checkClientLoginRateLimit,
  checkClientSignupRateLimit,
} from "./rate-limit-client-auth";

test("clientIpFromHeaders reads cf-connecting-ip and falls back to sin-ip", () => {
  assert.equal(clientIpFromHeaders(new Headers({ "cf-connecting-ip": " 1.2.3.4 " })), "1.2.3.4");
  assert.equal(clientIpFromHeaders(new Headers()), "sin-ip");
});

test("checkClientLoginRateLimit builds IP and normalized email keys and returns 429 when denied", async () => {
  let receivedKeys: string[] = [];
  const fakeAllow: IAuthRateLimiter = {
    async allowLogin(keys) {
      receivedKeys = keys;
      return true;
    },
    async allowSignup() {
      return true;
    },
  };
  const ok = await checkClientLoginRateLimit(fakeAllow, "1.2.3.4", "  ANA@Ejemplo.CU ");
  assert.deepEqual(receivedKeys, ["ingreso:ip:1.2.3.4", "ingreso:email:ana@ejemplo.cu"]);
  assert.deepEqual(ok, { allowed: true });

  const fakeDeny: IAuthRateLimiter = {
    async allowLogin() {
      return false;
    },
    async allowSignup() {
      return true;
    },
  };
  const denied = await checkClientLoginRateLimit(fakeDeny, "1.2.3.4", "ana@ejemplo.cu");
  assert.equal(denied.allowed, false);
  if (!denied.allowed) {
    assert.equal(denied.status, 429);
    assert.ok(denied.error.length > 0);
  }
});

test("checkClientSignupRateLimit builds IP and normalized email keys and returns 429 when denied", async () => {
  let receivedKeys: string[] = [];
  const fakeAllow: IAuthRateLimiter = {
    async allowLogin() {
      return true;
    },
    async allowSignup(keys) {
      receivedKeys = keys;
      return false;
    },
  };
  const denied = await checkClientSignupRateLimit(fakeAllow, "sin-ip", "  Nuevo@Correo.CU ");
  assert.deepEqual(receivedKeys, ["registro:ip:sin-ip", "registro:email:nuevo@correo.cu"]);
  assert.equal(denied.allowed, false);
  if (!denied.allowed) {
    assert.equal(denied.status, 429);
    assert.ok(denied.error.length > 0);
  }
});
