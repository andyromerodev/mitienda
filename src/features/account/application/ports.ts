export interface IAuthRateLimiter {
  allowLogin(keys: string[]): Promise<boolean>;
  allowSignup(keys: string[]): Promise<boolean>;
}

export interface IAccountDeletionGateway {
  hasStoreMembership(userId: string): Promise<boolean>;
  verifyPassword(email: string, password: string, headers: Headers): Promise<boolean>;
  deleteUserAndClearSession(userId: string, headers: Headers): Promise<Response | undefined>;
}
