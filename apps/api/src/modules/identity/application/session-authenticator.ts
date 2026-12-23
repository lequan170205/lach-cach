import {
  type Staff,
  StaffAuthenticator,
} from '../../../shared/application/staff-authenticator.js';
import type { StaffSessions } from './ports.js';
import { hashToken } from './session-token.js';

export class SessionAuthenticator extends StaffAuthenticator {
  constructor(private readonly sessions: StaffSessions) {
    super();
  }

  async authenticate(token: string): Promise<Staff | null> {
    return this.sessions.findStaff(await hashToken(token));
  }

  async logOut(token: string): Promise<void> {
    await this.sessions.end(await hashToken(token));
  }
}
