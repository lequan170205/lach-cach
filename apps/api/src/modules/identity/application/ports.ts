import type { Staff, StaffRole } from '@shop/contracts';

export interface Account extends Staff {
  passwordHash: string;
}

export interface NewAccount {
  id: string;
  email: string;
  name: string;
  role: StaffRole;
  passwordHash: string;
}

export abstract class StaffAccounts {
  /** @returns false if the email already has an account. */
  abstract add(account: NewAccount): Promise<boolean>;
  /** Leaves out accounts that were disabled. */
  abstract findByEmail(email: string): Promise<Account | null>;
  /** Also ends all sessions. @returns false if there is no such account. */
  abstract disable(email: string): Promise<boolean>;
}

/** Knows tokens only by their hash, so a leaked table opens no session. */
export abstract class StaffSessions {
  abstract start(
    tokenHash: string,
    staffId: string,
    expiresAt: Date,
  ): Promise<void>;
  abstract findStaff(tokenHash: string): Promise<Staff | null>;
  abstract end(tokenHash: string): Promise<void>;
}

export abstract class LogInAttempts {
  /** Counts this attempt too, so that simultaneous guesses are all counted. */
  abstract countNew(email: string, since: Date): Promise<number>;
  abstract clear(email: string): Promise<void>;
}

export abstract class PasswordHasher {
  abstract hash(password: string): Promise<string>;
  abstract matches(password: string, hash: string): Promise<boolean>;
}
