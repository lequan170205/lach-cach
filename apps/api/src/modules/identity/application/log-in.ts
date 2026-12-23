import type { LogIn as Credentials, Session } from '@shop/contracts';
import {
  TooManyAttemptsError,
  UnauthenticatedError,
} from '../../../shared/domain/domain-error.js';
import type {
  LogInAttempts,
  PasswordHasher,
  StaffAccounts,
  StaffSessions,
} from './ports.js';
import { hashToken, newToken } from './session-token.js';

const MAX_ATTEMPTS = 10;
const ATTEMPT_WINDOW_MS = 15 * 60 * 1000;
/** One working day, after which everyone logs in again. */
const SESSION_MS = 12 * 60 * 60 * 1000;

export class LogIn {
  /** Checked when the email is unknown, so that both cases take equally long. */
  private readonly decoyHash: Promise<string>;

  constructor(
    private readonly accounts: StaffAccounts,
    private readonly sessions: StaffSessions,
    private readonly attempts: LogInAttempts,
    private readonly passwords: PasswordHasher,
  ) {
    this.decoyHash = passwords.hash(newToken());
  }

  async execute({ email, password }: Credentials): Promise<Session> {
    const windowStart = new Date(Date.now() - ATTEMPT_WINDOW_MS);
    const attempts = await this.attempts.countNew(email, windowStart);
    if (attempts > MAX_ATTEMPTS) {
      throw new TooManyAttemptsError(
        'TOO_MANY_ATTEMPTS',
        'Too many failed attempts, try again later',
      );
    }

    const account = await this.accounts.findByEmail(email);
    const matches = await this.passwords.matches(
      password,
      account?.passwordHash ?? (await this.decoyHash),
    );
    if (!account || !matches) {
      // Does not say which of the two was wrong.
      throw new UnauthenticatedError(
        'WRONG_CREDENTIALS',
        'Wrong email or password',
      );
    }

    const token = newToken();
    const expiresAt = new Date(Date.now() + SESSION_MS);
    await this.sessions.start(await hashToken(token), account.id, expiresAt);
    await this.attempts.clear(email);
    const { id, name, role } = account;
    return {
      token,
      expiresAt: expiresAt.toISOString(),
      staff: { id, name, role },
    };
  }
}
