import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  FORGOT_PASSWORD_NEUTRAL_MESSAGE,
  parseForgotPasswordInput,
  parseLoginInput,
  parseSignupInput,
  translateAuthError,
} from "./client-auth";

describe("client-auth domain", () => {
  it("parses valid signup input and trims/normalizes fields", () => {
    const res = parseSignupInput({ name: " Ana ", email: " ANA@TIENDA.PE ", password: "password123" });
    assert.deepEqual(res, {
      ok: true,
      value: { name: "Ana", email: "ana@tienda.pe", password: "password123" },
    });
  });

  it("accepts Spanish field aliases for signup", () => {
    const res = parseSignupInput({ nombre: "Luis", correo: "luis@tienda.pe", contrasena: "password123" });
    assert.equal(res.ok, true);
    if (res.ok) assert.equal(res.value.name, "Luis");
  });

  it("rejects short password on signup", () => {
    const res = parseSignupInput({ name: "Ana", email: "ana@tienda.pe", password: "short" });
    assert.equal(res.ok, false);
  });

  it("rejects missing password on login", () => {
    const res = parseLoginInput({ email: "ana@tienda.pe", password: "" });
    assert.equal(res.ok, false);
  });

  it("validates email on forgot password", () => {
    assert.equal(parseForgotPasswordInput({ email: "invalid" }).ok, false);
    const valid = parseForgotPasswordInput({ email: "User@Example.com" });
    assert.deepEqual(valid, { ok: true, value: { email: "user@example.com" } });
    assert.ok(FORGOT_PASSWORD_NEUTRAL_MESSAGE.includes("Si el correo está registrado"));
  });

  it("translates Better Auth error codes to Spanish messages and statuses", () => {
    assert.deepEqual(translateAuthError("INVALID_EMAIL_OR_PASSWORD", 401), {
      status: 401,
      message: "Correo o contraseña incorrectos.",
    });
    assert.deepEqual(translateAuthError("USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL", 422), {
      status: 409,
      message: "Ya existe una cuenta con ese correo.",
    });
    assert.deepEqual(translateAuthError("TOO_MANY_REQUESTS", 429), {
      status: 429,
      message: "Demasiados intentos. Espera un minuto.",
    });
  });
});
