import { translateAuthError } from "../domain/client-auth";
import { loginRateLimitKeys, signupRateLimitKeys } from "../domain/auth-rate-limit";
import type { IAuthRateLimiter } from "./ports";

export type RateLimitDecision =
  | { allowed: true }
  | { allowed: false; status: 429; error: string };

async function checkLimit(
  allow: (keys: string[]) => Promise<boolean>,
  keys: string[],
): Promise<RateLimitDecision> {
  if (await allow(keys)) {
    return { allowed: true };
  }
  const translated = translateAuthError("TOO_MANY_REQUESTS", 429);
  return { allowed: false, status: 429, error: translated.message };
}

/** Checks login rate limits (and account deletion attempts) by IP and normalized email. */
export function checkClientLoginRateLimit(
  limiter: IAuthRateLimiter,
  ip: string,
  email: string,
): Promise<RateLimitDecision> {
  return checkLimit((keys) => limiter.allowLogin(keys), loginRateLimitKeys(ip, email));
}

/** Checks signup rate limits by IP and normalized email. */
export function checkClientSignupRateLimit(
  limiter: IAuthRateLimiter,
  ip: string,
  email: string,
): Promise<RateLimitDecision> {
  return checkLimit((keys) => limiter.allowSignup(keys), signupRateLimitKeys(ip, email));
}
