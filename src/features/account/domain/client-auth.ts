/** Pure validation and error translation for client account endpoints. */

export const MIN_PASSWORD_LENGTH = 8;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type SignupInput = {
  name: string;
  email: string;
  password: string;
};

export type LoginInput = {
  email: string;
  password: string;
};

export type ValidationResult<T> = { ok: true; value: T } | { ok: false; error: string };

function readString(obj: Record<string, unknown>, ...keys: string[]): string {
  for (const key of keys) {
    const raw = obj[key];
    if (typeof raw === "string") return raw;
  }
  return "";
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function validateEmail(raw: string): ValidationResult<string> {
  const email = normalizeEmail(raw);
  if (!email || !EMAIL_PATTERN.test(email)) {
    return { ok: false, error: "Escribe un correo válido." };
  }
  return { ok: true, value: email };
}

export function parseSignupInput(body: unknown): ValidationResult<SignupInput> {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Completa tu nombre, correo y contraseña." };
  }
  const obj = body as Record<string, unknown>;
  const name = readString(obj, "name", "nombre").trim();
  const emailCheck = validateEmail(readString(obj, "email", "correo"));
  const password = readString(obj, "password", "contrasena");

  if (!name) return { ok: false, error: "Escribe tu nombre." };
  if (!emailCheck.ok) return emailCheck;
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { ok: false, error: `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.` };
  }
  return { ok: true, value: { name, email: emailCheck.value, password } };
}

export function parseLoginInput(body: unknown): ValidationResult<LoginInput> {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Escribe tu correo y tu contraseña." };
  }
  const obj = body as Record<string, unknown>;
  const emailCheck = validateEmail(readString(obj, "email", "correo"));
  const password = readString(obj, "password", "contrasena");

  if (!emailCheck.ok || !password) {
    return { ok: false, error: "Escribe tu correo y tu contraseña." };
  }
  return { ok: true, value: { email: emailCheck.value, password } };
}

export function parseForgotPasswordInput(body: unknown): ValidationResult<{ email: string }> {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Escribe un correo válido." };
  }
  const obj = body as Record<string, unknown>;
  const emailCheck = validateEmail(readString(obj, "email", "correo"));
  if (!emailCheck.ok) return emailCheck;
  return { ok: true, value: { email: emailCheck.value } };
}

export function parseDeleteAccountInput(body: unknown): ValidationResult<{ password: string }> {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Escribe tu contraseña actual." };
  }
  const obj = body as Record<string, unknown>;
  const password = readString(obj, "password", "contrasena");
  if (!password) {
    return { ok: false, error: "Escribe tu contraseña actual." };
  }
  return { ok: true, value: { password } };
}

export function translateAuthError(code?: string, status?: number): { status: number; message: string } {
  switch (code) {
    case "INVALID_EMAIL_OR_PASSWORD":
      return { status: 401, message: "Correo o contraseña incorrectos." };
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return { status: 409, message: "Ya existe una cuenta con ese correo." };
    case "PASSWORD_TOO_SHORT":
      return { status: 400, message: `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.` };
    case "TOO_MANY_REQUESTS":
      return { status: 429, message: "Demasiados intentos. Espera un minuto." };
    default:
      return {
        status: status && status >= 400 && status < 600 ? status : 400,
        message: "No pudimos completar la solicitud. Inténtalo de nuevo.",
      };
  }
}

export const FORGOT_PASSWORD_NEUTRAL_MESSAGE =
  "Si el correo está registrado, enviamos un enlace para restablecer tu contraseña.";
