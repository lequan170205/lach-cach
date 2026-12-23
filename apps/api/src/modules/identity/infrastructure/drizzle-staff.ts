import type { Staff } from '@shop/contracts';
import { and, count, eq, gt, lte } from 'drizzle-orm';
import type { DbSession } from '../../../database/db-session.js';
import {
  type Account,
  LogInAttempts,
  type NewAccount,
  StaffAccounts,
  StaffSessions,
} from '../application/ports.js';
import {
  logInAttempts,
  staffAccounts,
  staffSessions,
} from './identity.schema.js';

export class DrizzleStaffAccounts extends StaffAccounts {
  constructor(private readonly session: DbSession) {
    super();
  }

  async add(account: NewAccount): Promise<boolean> {
    const { rowCount } = await this.session.executor
      .insert(staffAccounts)
      .values(account)
      .onConflictDoNothing({ target: staffAccounts.email });
    return rowCount === 1;
  }

  async findByEmail(email: string): Promise<Account | null> {
    const [row] = await this.session.executor
      .select({
        id: staffAccounts.id,
        name: staffAccounts.name,
        role: staffAccounts.role,
        passwordHash: staffAccounts.passwordHash,
      })
      .from(staffAccounts)
      .where(
        and(eq(staffAccounts.email, email), eq(staffAccounts.disabled, false)),
      );
    return row ?? null;
  }

  disable(email: string): Promise<boolean> {
    return this.session.run(async () => {
      const [account] = await this.session.executor
        .update(staffAccounts)
        .set({ disabled: true })
        .where(eq(staffAccounts.email, email))
        .returning({ id: staffAccounts.id });
      if (!account) return false;

      await this.session.executor
        .delete(staffSessions)
        .where(eq(staffSessions.staffId, account.id));
      return true;
    });
  }
}

export class DrizzleStaffSessions extends StaffSessions {
  constructor(private readonly session: DbSession) {
    super();
  }

  async start(
    tokenHash: string,
    staffId: string,
    expiresAt: Date,
  ): Promise<void> {
    await this.session.executor
      .delete(staffSessions)
      .where(lte(staffSessions.expiresAt, new Date()));
    await this.session.executor
      .insert(staffSessions)
      .values({ tokenHash, staffId, expiresAt });
  }

  async findStaff(tokenHash: string): Promise<Staff | null> {
    const [row] = await this.session.executor
      .select({
        id: staffAccounts.id,
        name: staffAccounts.name,
        role: staffAccounts.role,
      })
      .from(staffSessions)
      .innerJoin(staffAccounts, eq(staffAccounts.id, staffSessions.staffId))
      .where(
        and(
          eq(staffSessions.tokenHash, tokenHash),
          gt(staffSessions.expiresAt, new Date()),
          eq(staffAccounts.disabled, false),
        ),
      );
    return row ?? null;
  }

  async end(tokenHash: string): Promise<void> {
    await this.session.executor
      .delete(staffSessions)
      .where(eq(staffSessions.tokenHash, tokenHash));
  }
}

export class DrizzleLogInAttempts extends LogInAttempts {
  constructor(private readonly session: DbSession) {
    super();
  }

  async countNew(email: string, since: Date): Promise<number> {
    await this.session.executor
      .delete(logInAttempts)
      .where(lte(logInAttempts.at, since));
    await this.session.executor.insert(logInAttempts).values({ email });
    const [row] = await this.session.executor
      .select({ total: count() })
      .from(logInAttempts)
      .where(eq(logInAttempts.email, email));
    return row?.total ?? 0;
  }

  async clear(email: string): Promise<void> {
    await this.session.executor
      .delete(logInAttempts)
      .where(eq(logInAttempts.email, email));
  }
}
