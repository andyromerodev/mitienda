export interface IAuthRateLimiter {
  allowLogin(keys: string[]): Promise<boolean>;
  allowSignup(keys: string[]): Promise<boolean>;
}

export interface IAccountDeletionGateway {
  hasStoreMembership(userId: string): Promise<boolean>;
  verifyPassword(email: string, password: string, headers: Headers): Promise<boolean>;
  authenticate(email: string, password: string, headers: Headers): Promise<string | null>;
  clearSession(headers: Headers): Promise<Response | undefined>;
  deleteUserAndClearSession(userId: string, headers: Headers): Promise<Response | undefined>;
}
