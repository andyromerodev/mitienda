export interface IAuthRateLimiter {
  allowLogin(keys: string[]): Promise<boolean>;
  allowSignup(keys: string[]): Promise<boolean>;
}
