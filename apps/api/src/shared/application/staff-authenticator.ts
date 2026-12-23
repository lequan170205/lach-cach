import type { Staff } from '@shop/contracts';

export type { Staff };

/** Finds out who is behind a request. The identity module knows how. */
export abstract class StaffAuthenticator {
  /** @returns null if the token is unknown, expired or withdrawn. */
  abstract authenticate(token: string): Promise<Staff | null>;
}
