/** Errors whose message is written for the user and is safe to send to a client. */
export class DomainError extends Error {}

/** Thrown when a rate limiter rejects a request; its message is safe to show to the user. */
export class RateLimitError extends Error {}

/** Message for a client: only domain errors speak for themselves; anything else is logged and hidden. */
export function publicErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof DomainError) return error.message;
  console.error(error);
  return fallback;
}
